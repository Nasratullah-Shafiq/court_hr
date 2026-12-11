
/** @odoo-module **/

import { Component } from "@odoo/owl";
import { View } from "@web/views/view";

export class EmbeddedEmployeeForm extends Component {
    static template = "egp_hr.EmbeddedEmployeeForm";

    static components = {
        View,
    };

    static props = {
        employeeId: Number,
    };
}
