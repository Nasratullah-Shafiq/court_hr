# -*- coding: utf-8 -*-
from odoo import fields, models, api, _
from dateutil.relativedelta import relativedelta
from odoo.exceptions import ValidationError
import datetime
import re

# Your Python code (e.g., in a controller or model)

class EmployeeExperience(models.Model):
    _name = 'employee.experience'
    _description = 'Employee Experience'
    _inherit = ['mail.thread', 'mail.activity.mixin']
    
    employee_id = fields.Many2one('hr.employee', string='Employee', tracking=True)
    job_id = fields.Many2one('hr.job', string='Job', related='employee_id.job_id', store=True, readonly=True,
                             tracking=True)
    department_id = fields.Many2one('hr.department', related='employee_id.department_id', string='Department',
                                    tracking=True)
    father_name = fields.Char(
        string='Father Name',
        related='employee_id.father_name',
        store=True,
        readonly=True
    )
    grand_father_name = fields.Char(
        string='Grand Father Name',
        related='employee_id.grand_father_name',
        store=True,
        readonly=True
    )

    organization_id = fields.Many2one('employee.organization', string="Organization", tracking=True)
    letter_number = fields.Char(string='Letter Number', tracking=True)
    letter_date = fields.Date(string='Letter Date', tracking=True)
    position_title = fields.Char(string='Position Title', tracking=True)
    job_position_id = fields.Many2one('employee.experience.job', string='Job Position',
        ondelete='restrict'
    )
    department = fields.Many2one('employee.experience.department', string='Department',
        ondelete='restrict'
    )
    country_id = fields.Many2one('res.country', string='Country', default=lambda self: self.env.ref('base.af'),
        tracking=True
    )
    province_id = fields.Many2one('res.country.state', string='Province', domain="[('country_id', '=', country_id)]",
        tracking=True
    )
    district = fields.Many2one(
        'employee.district', string="District", tracking=True, ondelete='cascade',
        domain="[('province_id', '=?', province_id)]",
        groups="egp_hr.group_employee_officers,egp_hr.group_employee_expert"
    )
    grade_id = fields.Many2one('employee.grade', string="Grade", tracking=True)
    step_id = fields.Many2one('employee.step', string="Step", tracking=True)
    status_id = fields.Many2one('employee.status', string="Status", required=True, tracking=True)
    experience_type = fields.Selection([
        ('formal', 'Formal'),
        ('service', 'Service'),
    ], string='Employment Type', required=True,
        default='formal', tracking=True)
    job_start_date = fields.Date(string='Start Date', tracking=True)
    job_end_date = fields.Date(string='End Date', tracking=True)
    organization_type = fields.Selection([('Civil', 'Civil'), ('Military', 'Military'), ('NGO', 'NGO'),
                                          ('international_organization', 'International Organization'),
                                          ('united_nations', 'United Nations')], string="Organization Type", tracking=True)
    job_remarks = fields.Text(string='Remarks', tracking=True)
    duration_human_readable = fields.Char(
        string="Service Duration",
        compute="_compute_duration_human_readable",
        store=True, tracking=True
    )

    court_level = fields.Selection([
        ('مرکز', 'مرکز'),
        ('تمیز مرکزی', 'تمیز مرکزی'),
        ('تمیز زون قندهار', 'تمیز زون قندهار'),
        ('مرافعه', 'مرافعه'),
        ('ابتداییه', 'ابتداییه'),
        ('نظامی', 'نظامی')
    ], default="مرکز", string="Court Level", tracking=True,
        groups="egp_hr.group_employee_officers,egp_hr.group_employee_expert")

    attachments = fields.Many2many('ir.attachment', string="Attachments", tracking=True)

    experience_month = fields.Selection(
        [
            ('1', 'January'), ('2', 'February'), ('3', 'March'), ('4', 'April'),
            ('5', 'May'), ('6', 'June'), ('7', 'July'), ('8', 'August'),
            ('9', 'September'), ('10', 'October'), ('11', 'November'), ('12', 'December')
        ],
        string="Experience Month",
        compute="_compute_experience_year_month",
        store=True, tracking=True
    )

    # --------------------------------------------------
    # Experience Year
    # --------------------------------------------------
    experience_year = fields.Selection(
        selection=lambda self: [
            (str(y), str(y)) for y in range(
                datetime.date.today().year - 30,
                datetime.date.today().year + 10
            )
        ],
        string="Experience Year",
        compute="_compute_experience_year_month",
        store=True, tracking=True
    )

    # --------------------------------------------------
    # Compute Method
    # --------------------------------------------------
    @api.depends('job_end_date')
    def _compute_experience_year_month(self):
        for rec in self:
            if rec.job_end_date:
                rec.experience_month = str(rec.job_end_date.month)
                rec.experience_year = str(rec.job_end_date.year)
            else:
                rec.experience_month = False
                rec.experience_year = False


    @api.depends('job_start_date', 'job_end_date')
    def _compute_duration_human_readable(self):
        for record in self:
            if record.job_start_date and record.job_end_date:
                # Validation: Check if start date is greater than end date
                if record.job_start_date > record.job_end_date:
                    raise ValidationError("The start date must be earlier than or equal to the end date.")

                # Calculate the duration using relativedelta
                rdelta = relativedelta(record.job_end_date, record.job_start_date)

                # Build the human-readable duration string
                duration_parts = []
                if rdelta.years:
                    duration_parts.append(f"{rdelta.years} year{'s' if rdelta.years > 1 else ''}")
                if rdelta.months:
                    duration_parts.append(f"{rdelta.months} month{'s' if rdelta.months > 1 else ''}")

                # Join the parts with 'and' if both years and months exist
                record.duration_human_readable = " and ".join(duration_parts)
            else:
                record.duration_human_readable = "0 months"


class EmployeeOrganization(models.Model):
    _name = 'employee.organization'
    _description = 'Employee Organization'

    name = fields.Char(string='Organization', required=True, translate=True, unique=True)

    @api.constrains('name')
    def _check_name_constraints(self):
        for record in self:
            # Check for duplicates at the application level
            if self.search_count([('name', '=', record.name)]) > 1:
                raise ValidationError("The Organization name must be unique!")


class EmployeeStatus(models.Model):
    _name = 'employee.status'
    _description = 'Employee Status'

    name = fields.Char(string='Status', tracking=True)

    @api.constrains('name')
    def _check_unique_name(self):
        for record in self:
            if self.search_count([('name', '=', record.name)]) > 1:
                raise ValidationError('The status must be unique!')



class EmployeeGrade(models.Model):
    _name = 'employee.grade'
    _description = 'Employee Grade'

    name = fields.Char(string='Grade', required=True, translate=True, unique=True, tracking=True)

    position_type = fields.Selection([
        ('civil', 'ملکي'),
        ('military', 'نظامي'),
        ('NTA', 'NTA'),
    ], string='Position Type', required=True)

    @api.constrains('name')
    def _check_name_constraints(self):
        for record in self:
            # Check for duplicates at the application level
            if self.search_count([('name', '=', record.name)]) > 1:
                raise ValidationError("The Grade name must be unique!")


class EmployeeExperienceJob(models.Model):
    _name = 'employee.experience.job'
    _description = 'Previous Job Position'
    _rec_name = 'name'
    _order = 'name'

    name = fields.Char(
        string='Job Position',
        required=True,
        index=True
    )

    active = fields.Boolean(
        string='Active',
        default=True
    )

    @api.constrains('name')
    def _check_unique_job_position(self):
        for record in self:
            if not record.name:
                continue

            existing = self.search([
                ('id', '!=', record.id),
                ('name', '=ilike', record.name.strip())
            ], limit=1)

            if existing:
                raise ValidationError(
                    _("The job position '%s' already exists.") % record.name
                )


class EmployeeExperienceDepartment(models.Model):
    _name = 'employee.experience.department'
    _description = 'Previous Department'
    _rec_name = 'name'
    _order = 'name'

    name = fields.Char(
        string='Department',
        required=True,
        index=True
    )

    active = fields.Boolean(
        string='Active',
        default=True
    )

    @api.constrains('name')
    def _check_unique_department(self):
        for record in self:
            if not record.name:
                continue

            existing = self.search([
                ('id', '!=', record.id),
                ('name', '=ilike', record.name.strip())
            ], limit=1)

            if existing:
                raise ValidationError(
                    _("The department '%s' already exists.") % record.name
                )
