from odoo import api, models


class EmployeeHierarchyReport(models.AbstractModel):
    _name = 'report.egp_hr_org_structure.report_employee_hierarchy'
    _description = 'Employee Organizational Hierarchy Report'

    @api.model
    def _get_report_values(self, docids, data=None):

        # Get employees belonging to the currently selected company.
        company = self.env.company

        employees = self.env['hr.employee'].search([
            ('active', '=', True),
            ('company_id', 'in', [False, company.id]),
        ], order='name asc')

        employee_ids = set(employees.ids)

        # Map employees by their manager.
        children_by_parent = {}

        for employee in employees:
            manager_id = employee.parent_id.id

            if manager_id in employee_ids:
                children_by_parent.setdefault(
                    manager_id, self.env['hr.employee']
                )
                children_by_parent[manager_id] |= employee

        # Find employees whose managers are not in this report.
        roots = employees.filtered(
            lambda employee:
                not employee.parent_id
                or employee.parent_id.id not in employee_ids
        )

        visited = set()

        def build_node(employee, path=None):
            path = set(path or [])

            if employee.id in path or employee.id in visited:
                return None

            path.add(employee.id)
            visited.add(employee.id)

            children = []

            for child in children_by_parent.get(
                employee.id, self.env['hr.employee']
            ):
                node = build_node(child, path)

                if node:
                    children.append(node)

            return {
                'employee': employee,
                'children': children,
            }

        hierarchy = []

        # Build normal organizational trees.
        for employee in roots:
            node = build_node(employee)

            if node:
                hierarchy.append(node)

        # Include any remaining employees, including isolated
        # circular reporting relationships.
        for employee in employees:
            if employee.id not in visited:
                node = build_node(employee)

                if node:
                    hierarchy.append(node)

        return {
            'doc_ids': employees.ids,
            'doc_model': 'hr.employee',
            'docs': employees,
            'company': company,
            'hierarchy': hierarchy,
            'employee_count': len(employees),
        }
