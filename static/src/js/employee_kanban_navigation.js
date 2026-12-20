/** @odoo-module **/

import { registry } from "@web/core/registry";
import { KanbanController } from "@web/views/kanban/kanban_controller";
import { kanbanView } from "@web/views/kanban/kanban_view";


class EmployeeKanbanController extends KanbanController {

    async openRecord(record, mode) {
        await this.actionService.doAction(
            "egp_hr.action_employee_management_client",
            {
                additionalContext: {
                    active_model: "hr.employee",
                    active_id: record.resId,
                    active_ids: [record.resId],
                },
            }
        );
    }

}


registry.category("views").add(
    "egp_employee_management_kanban",
    {
        ...kanbanView,
        Controller: EmployeeKanbanController,
    }
);
