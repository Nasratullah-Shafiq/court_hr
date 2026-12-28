
/** @odoo-module **/

import {Component} from "@odoo/owl";
import {View} from "@web/views/view";

export class EmbeddedEmployeeExperience extends Component {
    static template = "egp_hr.EmbeddedEmployeeExperience";

    static components = {
        View,
    };

    static props = {
        employeeId: Number,
    };
}
