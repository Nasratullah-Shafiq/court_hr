
/** @odoo-module **/

import {
    Component,
    onWillStart,
    onMounted,
    onWillUnmount,
    useState,
} from "@odoo/owl";

import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { loadJS } from "@web/core/assets";


class EmployeeDashboard extends Component {

    setup() {
        this.orm = useService("orm");
        this.actionService = useService("action");

        this.state = useState({
            // General
            total_count: 0,
            department_count: 0,
            job_position_count: 0,

            // Employees by position type
            civilian_employee_count: 0,
            military_employee_count: 0,

            // Employee job status
            current_count: 0,
            separated_count: 0,
            detached_count: 0,
            dismissed_count: 0,
            retired_count: 0,
            deceased_count: 0,
            undetermined_count: 0,

            // Gender
            male_count: 0,
            female_count: 0,
            other_gender_count: 0,

            // Employee category
            administrative_count: 0,
            service_count: 0,
            judicial_count: 0,
            military_count: 0,

            // Filter
            selected_year: "all",

            // Loading
            loading: true,
        });

        this.genderChart = null;
        this.statusChart = null;
        this.categoryChart = null;

        onWillStart(async () => {
            await loadJS(
                "https://cdn.jsdelivr.net/npm/chart.js"
            );

            await this.loadData();
        });

        onMounted(() => {
            this.renderCharts();
        });

        onWillUnmount(() => {
            this.destroyCharts();
        });
    }


    // =========================================================
    // EMPLOYEE DOMAIN
    // =========================================================

    getEmployeeDomain() {
        const domain = [];

        if (this.state.selected_year !== "all") {
            domain.push([
                "recruitment_date",
                ">=",
                `${this.state.selected_year}-01-01`,
            ]);

            domain.push([
                "recruitment_date",
                "<=",
                `${this.state.selected_year}-12-31`,
            ]);
        }

        return domain;
    }


    // =========================================================
    // LOAD DASHBOARD DATA
    // =========================================================

    async loadData() {
        this.state.loading = true;

        try {
            const domain = this.getEmployeeDomain();

            const [
                total_count,
                department_count,
                job_position_count,

                civilian_employee_count,
                military_employee_count,

                male_count,
                female_count,
                other_gender_count,

                current_count,
                separated_count,
                detached_count,
                dismissed_count,
                retired_count,
                deceased_count,
                undetermined_count,

                administrative_count,
                service_count,
                judicial_count,
                military_count,
            ] = await Promise.all([

                // General statistics

                this.orm.searchCount(
                    "hr.employee",
                    domain
                ),

                this.orm.searchCount(
                    "hr.department",
                    []
                ),

                this.orm.searchCount(
                    "hr.job",
                    []
                ),


                // Employees by position type

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["position_type", "=", "administrative"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["position_type", "=", "military"],
                    ]
                ),


                // Gender statistics

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["emp_gender", "=", "male"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["emp_gender", "=", "female"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["emp_gender", "=", "other"],
                    ]
                ),


                // Employee job status

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["job_status", "=", "برحال"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["job_status", "=", "منفصل"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["job_status", "=", "منفک"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["job_status", "=", "معزول"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["job_status", "=", "متقاعد"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["job_status", "=", "وفات"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["job_status", "=", "بی سرنوشت"],
                    ]
                ),


                // Employee categories

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["category", "=", "administrative"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["category", "=", "service"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["category", "=", "judicial"],
                    ]
                ),

                this.orm.searchCount(
                    "hr.employee",
                    [
                        ...domain,
                        ["category", "=", "military"],
                    ]
                ),
            ]);


            // =================================================
            // UPDATE DASHBOARD STATE
            // =================================================

            Object.assign(this.state, {
                total_count,
                department_count,
                job_position_count,

                civilian_employee_count,
                military_employee_count,

                male_count,
                female_count,
                other_gender_count,

                current_count,
                separated_count,
                detached_count,
                dismissed_count,
                retired_count,
                deceased_count,
                undetermined_count,

                administrative_count,
                service_count,
                judicial_count,
                military_count,
            });

        } finally {
            this.state.loading = false;
        }
    }


    // =========================================================
    // RECRUITMENT YEAR FILTER
    // =========================================================

    async onYearChange(ev) {
        this.state.selected_year = ev.target.value;

        await this.loadData();

        this.renderCharts();
    }


    // =========================================================
    // OPEN EMPLOYEES
    // =========================================================

    async openEmployees(domain = []) {
        await this.actionService.doAction({
            type: "ir.actions.act_window",
            name: "Employees",
            res_model: "hr.employee",
            views: [
                [false, "list"],
                [false, "form"],
            ],
            domain,
            target: "current",
        });
    }


    openAllEmployees() {
        return this.openEmployees(
            this.getEmployeeDomain()
        );
    }


    // =========================================================
    // OPEN EMPLOYEES BY POSITION TYPE
    // =========================================================

    openCivilianEmployees() {
        return this.openEmployees([
            ...this.getEmployeeDomain(),
            ["position_type", "=", "administrative"],
        ]);
    }


    openMilitaryEmployees() {
        return this.openEmployees([
            ...this.getEmployeeDomain(),
            ["position_type", "=", "military"],
        ]);
    }


    // =========================================================
    // OPEN EMPLOYEES BY JOB STATUS
    // =========================================================

    openEmployeesByStatus(status) {
        return this.openEmployees([
            ...this.getEmployeeDomain(),
            ["job_status", "=", status],
        ]);
    }


    openCurrentEmployees() {
        return this.openEmployeesByStatus("برحال");
    }


    openSeparatedEmployees() {
        return this.openEmployeesByStatus("منفصل");
    }


    openDetachedEmployees() {
        return this.openEmployeesByStatus("منفک");
    }


    openDismissedEmployees() {
        return this.openEmployeesByStatus("معزول");
    }


    openRetiredEmployees() {
        return this.openEmployeesByStatus("متقاعد");
    }


    openDeceasedEmployees() {
        return this.openEmployeesByStatus("وفات");
    }


    openUndeterminedEmployees() {
        return this.openEmployeesByStatus("بی سرنوشت");
    }


    // =========================================================
    // CHART MANAGEMENT
    // =========================================================

    destroyCharts() {
        if (this.genderChart) {
            this.genderChart.destroy();
            this.genderChart = null;
        }

        if (this.statusChart) {
            this.statusChart.destroy();
            this.statusChart = null;
        }

        if (this.categoryChart) {
            this.categoryChart.destroy();
            this.categoryChart = null;
        }
    }


    renderCharts() {
        this.renderGenderChart();
        this.renderStatusChart();
        this.renderCategoryChart();
    }


    // =========================================================
    // GENDER CHART
    // =========================================================

    renderGenderChart() {
        const canvas = document.getElementById(
            "employeeGenderChart"
        );

        if (!canvas) {
            return;
        }

        if (this.genderChart) {
            this.genderChart.destroy();
        }

        this.genderChart = new Chart(canvas, {
            type: "doughnut",

            data: {
                labels: [
                    "Male",
                    "Female",
                    "Other",
                ],

                datasets: [{
                    data: [
                        this.state.male_count,
                        this.state.female_count,
                        this.state.other_gender_count,
                    ],

                    backgroundColor: [
                        "#4e73df",
                        "#e83e8c",
                        "#858796",
                    ],

                    borderWidth: 2,
                    borderColor: "#ffffff",
                    hoverOffset: 6,
                }],
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "68%",

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            usePointStyle: true,
                            padding: 18,
                            boxWidth: 8,
                        },
                    },

                    tooltip: {
                        padding: 10,
                    },
                },
            },
        });
    }


    // =========================================================
    // JOB STATUS CHART
    // =========================================================

    renderStatusChart() {
        const canvas = document.getElementById(
            "employeeStatusChart"
        );

        if (!canvas) {
            return;
        }

        if (this.statusChart) {
            this.statusChart.destroy();
        }

        this.statusChart = new Chart(canvas, {
            type: "bar",

            data: {
                labels: [
                    "برحال",
                    "منفصل",
                    "منفک",
                    "معزول",
                    "متقاعد",
                    "وفات",
                    "بی سرنوشت",
                ],

                datasets: [{
                    label: "Employees",

                    data: [
                        this.state.current_count,
                        this.state.separated_count,
                        this.state.detached_count,
                        this.state.dismissed_count,
                        this.state.retired_count,
                        this.state.deceased_count,
                        this.state.undetermined_count,
                    ],

                    backgroundColor: [
                        "#1cc88a",
                        "#36b9cc",
                        "#f6c23e",
                        "#e74a3b",
                        "#858796",
                        "#5a5c69",
                        "#6f42c1",
                    ],

                    borderRadius: 7,
                    borderSkipped: false,
                    maxBarThickness: 42,
                }],
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false,
                    },

                    tooltip: {
                        padding: 10,
                    },
                },

                scales: {
                    x: {
                        grid: {
                            display: false,
                        },

                        ticks: {
                            color: "#737980",
                        },
                    },

                    y: {
                        beginAtZero: true,

                        grid: {
                            color: "#eef0f2",
                        },

                        ticks: {
                            stepSize: 1,
                            color: "#8a9096",
                        },
                    },
                },
            },
        });
    }


    // =========================================================
    // CATEGORY CHART
    // =========================================================

    renderCategoryChart() {
        const canvas = document.getElementById(
            "employeeCategoryChart"
        );

        if (!canvas) {
            return;
        }

        if (this.categoryChart) {
            this.categoryChart.destroy();
        }

        this.categoryChart = new Chart(canvas, {
            type: "bar",

            data: {
                labels: [
                    "Administrative",
                    "Service",
                    "Judicial",
                    "Military",
                ],

                datasets: [{
                    label: "Employees",

                    data: [
                        this.state.administrative_count,
                        this.state.service_count,
                        this.state.judicial_count,
                        this.state.military_count,
                    ],

                    backgroundColor: [
                        "#4e73df",
                        "#36b9cc",
                        "#1cc88a",
                        "#f6c23e",
                    ],

                    borderRadius: 7,
                    borderSkipped: false,
                    maxBarThickness: 45,
                }],
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false,
                    },

                    tooltip: {
                        padding: 10,
                    },
                },

                scales: {
                    x: {
                        grid: {
                            display: false,
                        },

                        ticks: {
                            color: "#737980",
                        },
                    },

                    y: {
                        beginAtZero: true,

                        grid: {
                            color: "#eef0f2",
                        },

                        ticks: {
                            stepSize: 1,
                            color: "#8a9096",
                        },
                    },
                },
            },
        });
    }
}


// =============================================================
// TEMPLATE
// =============================================================

EmployeeDashboard.template = "employee_dashboard.Main";


// =============================================================
// REGISTER CLIENT ACTION
// =============================================================

registry
    .category("actions")
    .add(
        "employee_dashboard",
        EmployeeDashboard
    );
