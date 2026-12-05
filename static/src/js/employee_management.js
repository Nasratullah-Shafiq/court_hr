/** @odoo-module **/

import {registry} from "@web/core/registry";
import {Component, useState} from "@odoo/owl";
import {useService} from "@web/core/utils/hooks";
import {EmbeddedEmployeeForm} from "./employee_management_form";
import {EmbeddedEmployeeExperience, EmbeddedModelView} from "./employee_management_model_view";
import { View } from "@web/views/view";

export class EmployeeManagement extends Component {
    static template = "egp_hr.EmployeeManagementFormView";

    // Register child components
    static components = {
        EmbeddedEmployeeForm,
        EmbeddedModelView,
        EmbeddedEmployeeExperience,
        View,
    };

    setup() {
        this.orm = useService("orm");
        this.notification = useService("notification");

        this.sections = [
            {key: "personal", label: "Personal Information", icon: "fa-user"},
            {key: "employment", label: "Employment", icon: "fa-briefcase"},
            {key: "education", label: "Education", icon: "fa-graduation-cap"},
            {key: "experience", label: "Experience", icon: "fa-history"},
            {key: "travel", label: "Travel", icon: "fa-plane"},
            {key: "exams", label: "Exams", icon: "fa-file-text-o"},
            {key: "language", label: "Language", icon: "fa-language"},
            {key: "property", label: "Property", icon: "fa-building"},
            {key: "guarantee", label: "Guarantee", icon: "fa-shield"},
            {key: "training", label: "Training", icon: "fa-book"},
            {key: "reward", label: "Reward", icon: "fa-trophy"},
            {key: "punishment", label: "Punishment", icon: "fa-gavel"},
            {key: "publication", label: "Publication", icon: "fa-bookmark"},
            {key: "health", label: "Health", icon: "fa-heartbeat"},
            {key: "appraisal", label: "Appraisal", icon: "fa-bar-chart"},
        ];

        this.state = useState({
            employees: [],
            selectedEmployee: null,
            activeSection: "personal",
            loading: true,
            error: null,

            experiences: [],
            experienceLoading: false,
            experienceFormOpen: false,
            editingExperienceId: null,
            experienceSaving: false,

            experienceForm: this.emptyExperienceForm(),

            experienceOptions: {
                organizations: [],
                jobs: [],
                grades: [],
                steps: [],
                departments: [],
                statuses: [],
            },
        });

        this.loadEmployees();
    }

    emptyExperienceForm() {
        return {
            organization_id: "",
            job_id: "",
            grade_id: "",
            step_id: "",
            department: "",
            status_id: "",
            job_start_date: "",
            job_end_date: "",
            organization_type: "",
            duration_human_readable: "",
            job_remarks: "",
        };
    }

    // --------------------------------------------------
    // LOAD EMPLOYEES
    // --------------------------------------------------

    async loadEmployees() {
        this.state.loading = true;
        this.state.error = null;

        const employeeFields = [
            // Basic employee information
            "name",
            "father_name",
            "grand_father_name",
            "mobile_phone",
            "work_email",
            "work_phone",

            // Employment information
            "job_id",
            "department_id",
            "company_id",
            "parent_id",
            "position_type",
            "job_status",
            "execution_type",
            "court_level",
            "category",

            // Appointment and approval
            "approval_date",
            "p2_form_no",
            "p2_approval_date",

            // Location
            "job_province",
            "job_district",

            // Employment details
            "resign_date",
            "remarks",
            "pezhand_department",
            "deputy_ministry_procurement",
            "employment_reference_number",

            // Recruitment
            "recruitment_type",
            "recruitment_date",
            "service_duration",

            // Grade and organizational information
            "grade_id",
            "step_id",
            "organizer",
            "arranger_id",
            "approver",

            // Transfer
            "transfer_reason",
            "transfer_date",

            // Attachments
            "attachments",
        ];

        try {
            const employees = await this.orm.searchRead(
                "hr.employee",
                [],
                employeeFields,
                {
                    limit: 500,
                    order: "name asc",
                }
            );

            this.state.employees = employees;

            if (employees.length) {
                this.state.selectedEmployee = employees[0];

                await this.loadExperienceOptions();
                await this.loadExperiences();
            } else {
                this.state.selectedEmployee = null;
            }

        } catch (error) {
            console.error("Could not load employees:", error);

            this.state.error =
                "Unable to load employees. Please check your access rights.";

        } finally {
            this.state.loading = false;
        }
    }

    // --------------------------------------------------
    // EMPLOYEE SELECTION
    // --------------------------------------------------

    async onEmployeeChange(event) {
        const employeeId = Number(event.target.value);

        this.state.selectedEmployee =
            this.state.employees.find(
                (employee) => employee.id === employeeId
            ) || null;

        this.closeExperienceForm();

        if (this.state.selectedEmployee) {
            await this.loadExperiences();
        } else {
            this.state.experiences = [];
        }
    }

    // --------------------------------------------------
    // SECTION NAVIGATION
    // --------------------------------------------------

    async setSection(sectionKey) {
        this.state.activeSection = sectionKey;

        if (sectionKey === "experience" && this.state.selectedEmployee) {
            await this.loadExperienceOptions();
            await this.loadExperiences();
        }
    }

    get activeSectionLabel() {
        const section = this.sections.find(
            (item) => item.key === this.state.activeSection
        );

        return section ? section.label : "";
    }

    // --------------------------------------------------
    // REFRESH EMPLOYEES
    // --------------------------------------------------

    async refreshEmployees() {
        const selectedId = this.state.selectedEmployee?.id;

        await this.loadEmployees();

        if (selectedId) {
            this.state.selectedEmployee =
                this.state.employees.find(
                    (employee) => employee.id === selectedId
                ) || this.state.employees[0] || null;

            await this.loadExperiences();
        }
    }

    // --------------------------------------------------
    // EXPERIENCE: LOAD DROPDOWN OPTIONS
    // --------------------------------------------------

    async loadExperienceOptions() {
        try {
            const [
                organizations,
                jobs,
                grades,
                steps,
                departments,
                statuses,
            ] = await Promise.all([
                this.orm.searchRead(
                    "employee.organization",
                    [],
                    ["name"],
                    {order: "name asc", limit: 1000}
                ),
                this.orm.searchRead(
                    "hr.job",
                    [],
                    ["name"],
                    {order: "name asc", limit: 1000}
                ),
                this.orm.searchRead(
                    "employee.grade",
                    [],
                    ["name"],
                    {order: "name asc", limit: 1000}
                ),
                this.orm.searchRead(
                    "employee.step",
                    [],
                    ["name"],
                    {order: "name asc", limit: 1000}
                ),
                this.orm.searchRead(
                    "hr.department",
                    [],
                    ["name"],
                    {order: "name asc", limit: 1000}
                ),
                this.orm.searchRead(
                    "employee.status",
                    [],
                    ["name"],
                    {order: "name asc", limit: 1000}
                ),
            ]);

            this.state.experienceOptions = {
                organizations,
                jobs,
                grades,
                steps,
                departments,
                statuses,
            };

        } catch (error) {
            console.error("Could not load Experience dropdown options:", error);

            this.notification.add(
                "Unable to load Experience selection fields. Check your access rights.",
                {type: "danger"}
            );
        }
    }

    // --------------------------------------------------
    // EXPERIENCE: LOAD RECORDS
    // --------------------------------------------------

    async loadExperiences() {
        const employee = this.state.selectedEmployee;

        if (!employee) {
            this.state.experiences = [];
            return;
        }

        this.state.experienceLoading = true;

        try {
            this.state.experiences = await this.orm.searchRead(
                "employee.experience",
                [["employee_id", "=", employee.id]],
                [
                    "organization_id",
                    "job_id",
                    "grade_id",
                    "step_id",
                    "department",
                    "status_id",
                    "job_start_date",
                    "job_end_date",
                    "organization_type",
                    "duration_human_readable",
                    "job_remarks",
                ],
                {
                    order: "job_start_date desc, id desc",
                    limit: 1000,
                }
            );

        } catch (error) {
            console.error("Could not load employee experiences:", error);

            this.notification.add(
                "Unable to load employee experiences. Check your access rights.",
                {type: "danger"}
            );

        } finally {
            this.state.experienceLoading = false;
        }
    }

    // --------------------------------------------------
    // EXPERIENCE: CREATE
    // --------------------------------------------------

    openNewExperienceForm() {
        if (!this.state.selectedEmployee) {
            this.notification.add(
                "Please select an employee first.",
                {type: "warning"}
            );
            return;
        }

        this.state.editingExperienceId = null;
        this.state.experienceForm = this.emptyExperienceForm();
        this.state.experienceFormOpen = true;
    }

    // --------------------------------------------------
    // EXPERIENCE: EDIT
    // --------------------------------------------------

    openEditExperienceForm(experience) {
        this.state.editingExperienceId = experience.id;

        this.state.experienceForm = {
            organization_id: experience.organization_id?.[0] || "",
            job_id: experience.job_id?.[0] || "",
            grade_id: experience.grade_id?.[0] || "",
            step_id: experience.step_id?.[0] || "",
            department: experience.department?.[0] || "",
            status_id: experience.status_id?.[0] || "",
            job_start_date: experience.job_start_date || "",
            job_end_date: experience.job_end_date || "",
            organization_type: experience.organization_type || "",
            duration_human_readable:
                experience.duration_human_readable || "",
            job_remarks: experience.job_remarks || "",
        };

        this.state.experienceFormOpen = true;
    }

    // --------------------------------------------------
    // EXPERIENCE: FORM INPUT
    // --------------------------------------------------

    // updateExperienceField(fieldName, value) {
    //     this.state.experienceForm[fieldName] = value;
    // }
    updateExperienceField(fieldName, value) {
        this.state.experienceForm[fieldName] = value;

        if (
            fieldName === "job_start_date" ||
            fieldName === "job_end_date"
        ) {
            const start = this.state.experienceForm.job_start_date;
            const end = this.state.experienceForm.job_end_date;

            if (start && end && start <= end) {
                const startDate = new Date(start + "T00:00:00");
                const endDate = new Date(end + "T00:00:00");

                let years = endDate.getFullYear() - startDate.getFullYear();
                let months = endDate.getMonth() - startDate.getMonth();

                if (endDate.getDate() < startDate.getDate()) {
                    months--;
                }

                if (months < 0) {
                    years--;
                    months += 12;
                }

                const parts = [];

                if (years > 0) {
                    parts.push(`${years} year${years > 1 ? "s" : ""}`);
                }

                if (months > 0) {
                    parts.push(`${months} month${months > 1 ? "s" : ""}`);
                }

                this.state.experienceForm.duration_human_readable =
                    parts.join(" and ") || "0 months";

            } else {
                this.state.experienceForm.duration_human_readable = "";
            }
        }
    }

    closeExperienceForm() {
        this.state.experienceFormOpen = false;
        this.state.editingExperienceId = null;
        this.state.experienceForm = this.emptyExperienceForm();
    }

    // --------------------------------------------------
    // EXPERIENCE: SAVE
    // --------------------------------------------------

    async saveExperience() {
        const employee = this.state.selectedEmployee;
        const form = this.state.experienceForm;

        if (!employee) {
            this.notification.add(
                "Please select an employee.",
                {type: "warning"}
            );
            return;
        }

        if (!form.status_id) {
            this.notification.add(
                "Status is required.",
                {type: "warning"}
            );
            return;
        }

        if (
            form.job_start_date &&
            form.job_end_date &&
            form.job_start_date > form.job_end_date
        ) {
            this.notification.add(
                "The start date must be earlier than or equal to the end date.",
                {type: "warning"}
            );
            return;
        }

        const values = {
            employee_id: employee.id,
            organization_id: form.organization_id
                ? Number(form.organization_id)
                : false,
            job_id: form.job_id ? Number(form.job_id) : false,
            grade_id: form.grade_id ? Number(form.grade_id) : false,
            step_id: form.step_id ? Number(form.step_id) : false,
            department: form.department ? Number(form.department) : false,
            status_id: Number(form.status_id),
            job_start_date: form.job_start_date || false,
            job_end_date: form.job_end_date || false,
            organization_type: form.organization_type || false,
            job_remarks: form.job_remarks || false,
        };

        this.state.experienceSaving = true;

        try {
            if (this.state.editingExperienceId) {
                await this.orm.write(
                    "employee.experience",
                    [this.state.editingExperienceId],
                    values
                );

                this.notification.add(
                    "Experience record updated successfully.",
                    {type: "success"}
                );

            } else {
                await this.orm.create("employee.experience", values);

                this.notification.add(
                    "Experience record created successfully.",
                    {type: "success"}
                );
            }

            this.closeExperienceForm();
            await this.loadExperiences();

        } catch (error) {
            console.error("Could not save experience:", error);

            this.notification.add(
                error.message || "Unable to save the experience record.",
                {type: "danger"}
            );

        } finally {
            this.state.experienceSaving = false;
        }
    }

    // --------------------------------------------------
    // EXPERIENCE: DELETE
    // --------------------------------------------------

    async deleteExperience(experience) {
        const confirmed = window.confirm(
            "Are you sure you want to delete this experience record?"
        );

        if (!confirmed) {
            return;
        }

        try {
            await this.orm.unlink(
                "employee.experience",
                [experience.id]
            );

            this.notification.add(
                "Experience record deleted successfully.",
                {type: "success"}
            );

            await this.loadExperiences();

        } catch (error) {
            console.error("Could not delete experience:", error);

            this.notification.add(
                error.message || "Unable to delete the experience record.",
                {type: "danger"}
            );
        }
    }
}

registry.category("actions").add(
    "egp_hr.employee_management",
    EmployeeManagement
);

//
//
// /** @odoo-module **/
//
// import { registry } from "@web/core/registry";
// import { Component, useState } from "@odoo/owl";
// import { useService } from "@web/core/utils/hooks";
// import { EmbeddedEmployeeForm } from "./employee_management_form";
// import {
//     EmbeddedEmployeeExperience,
//     EmbeddedModelView,
// } from "./employee_management_model_view";
//
// export class EmployeeManagement extends Component {
//     static template = "egp_hr.EmployeeManagementFormView";
//
//     static components = {
//         EmbeddedEmployeeForm,
//         EmbeddedModelView,
//         EmbeddedEmployeeExperience,
//     };
//
//     setup() {
//         this.orm = useService("orm");
//         this.notification = useService("notification");
//
//         this.sections = [
//             {key: "personal", label: "Personal Information", icon: "fa-user"},
//             {key: "employment", label: "Employment", icon: "fa-briefcase"},
//             {key: "education", label: "Education", icon: "fa-graduation-cap"},
//             {key: "experience", label: "Experience", icon: "fa-history"},
//             {key: "travel", label: "Travel", icon: "fa-plane"},
//             {key: "exams", label: "Exams", icon: "fa-file-text-o"},
//             {key: "language", label: "Language", icon: "fa-language"},
//             {key: "property", label: "Property", icon: "fa-building"},
//             {key: "guarantee", label: "Guarantee", icon: "fa-shield"},
//             {key: "training", label: "Training", icon: "fa-book"},
//             {key: "reward", label: "Reward", icon: "fa-trophy"},
//             {key: "punishment", label: "Punishment", icon: "fa-gavel"},
//             {key: "publication", label: "Publication", icon: "fa-bookmark"},
//             {key: "health", label: "Health", icon: "fa-heartbeat"},
//             {key: "appraisal", label: "Appraisal", icon: "fa-bar-chart"},
//         ];
//
//         this.state = useState({
//             employees: [],
//             selectedEmployee: null,
//             activeSection: "personal",
//             loading: true,
//             error: null,
//
//             experiences: [],
//             experienceLoading: false,
//             editingExperienceId: null,
//         });
//
//         // Bind callback used by the native Odoo form.
//         this.onExperienceSaved = this.onExperienceSaved.bind(this);
//
//         this.loadEmployees();
//     }
//
//     // --------------------------------------------------
//     // LOAD EMPLOYEES
//     // --------------------------------------------------
//
//     async loadEmployees() {
//         this.state.loading = true;
//         this.state.error = null;
//
//         const employeeFields = [
//             "name",
//             "father_name",
//             "grand_father_name",
//             "mobile_phone",
//             "work_email",
//             "work_phone",
//
//             "job_id",
//             "department_id",
//             "company_id",
//             "parent_id",
//             "position_type",
//             "job_status",
//             "execution_type",
//             "court_level",
//             "category",
//
//             "approval_date",
//             "p2_form_no",
//             "p2_approval_date",
//
//             "job_province",
//             "job_district",
//
//             "resign_date",
//             "remarks",
//             "pezhand_department",
//             "deputy_ministry_procurement",
//             "employment_reference_number",
//
//             "recruitment_type",
//             "recruitment_date",
//             "service_duration",
//
//             "grade_id",
//             "step_id",
//             "organizer",
//             "arranger_id",
//             "approver",
//
//             "transfer_reason",
//             "transfer_date",
//
//             "attachments",
//         ];
//
//         try {
//             const employees = await this.orm.searchRead(
//                 "hr.employee",
//                 [],
//                 employeeFields,
//                 {
//                     limit: 500,
//                     order: "name asc",
//                 }
//             );
//
//             this.state.employees = employees;
//
//             if (employees.length) {
//                 this.state.selectedEmployee = employees[0];
//                 await this.loadExperiences();
//             } else {
//                 this.state.selectedEmployee = null;
//                 this.state.experiences = [];
//             }
//
//         } catch (error) {
//             console.error("Could not load employees:", error);
//
//             this.state.error =
//                 "Unable to load employees. Please check your access rights.";
//
//         } finally {
//             this.state.loading = false;
//         }
//     }
//
//     // --------------------------------------------------
//     // EMPLOYEE SELECTION
//     // --------------------------------------------------
//
//     async onEmployeeChange(event) {
//         const employeeId = Number(event.target.value);
//
//         this.state.selectedEmployee =
//             this.state.employees.find(
//                 (employee) => employee.id === employeeId
//             ) || null;
//
//         // Reset the Experience form to a new record.
//         this.state.editingExperienceId = null;
//
//         if (this.state.selectedEmployee) {
//             await this.loadExperiences();
//         } else {
//             this.state.experiences = [];
//         }
//     }
//
//     // --------------------------------------------------
//     // SECTION NAVIGATION
//     // --------------------------------------------------
//
//     async setSection(sectionKey) {
//         this.state.activeSection = sectionKey;
//
//         if (sectionKey === "experience" && this.state.selectedEmployee) {
//             this.state.editingExperienceId = null;
//             await this.loadExperiences();
//         }
//     }
//
//     get activeSectionLabel() {
//         const section = this.sections.find(
//             (item) => item.key === this.state.activeSection
//         );
//
//         return section ? section.label : "";
//     }
//
//     // --------------------------------------------------
//     // REFRESH EMPLOYEES
//     // --------------------------------------------------
//
//     async refreshEmployees() {
//         const selectedId = this.state.selectedEmployee?.id;
//
//         await this.loadEmployees();
//
//         if (selectedId) {
//             this.state.selectedEmployee =
//                 this.state.employees.find(
//                     (employee) => employee.id === selectedId
//                 ) || this.state.employees[0] || null;
//
//             await this.loadExperiences();
//         }
//     }
//
//     // --------------------------------------------------
//     // EXPERIENCE: LOAD RECORDS
//     // --------------------------------------------------
//
//     async loadExperiences() {
//         const employee = this.state.selectedEmployee;
//
//         if (!employee) {
//             this.state.experiences = [];
//             return;
//         }
//
//         this.state.experienceLoading = true;
//
//         try {
//             this.state.experiences = await this.orm.searchRead(
//                 "employee.experience",
//                 [["employee_id", "=", employee.id]],
//                 [
//                     "organization_id",
//                     "job_id",
//                     "grade_id",
//                     "step_id",
//                     "department",
//                     "status_id",
//                     "job_start_date",
//                     "job_end_date",
//                     "organization_type",
//                     "duration_human_readable",
//                     "job_remarks",
//                 ],
//                 {
//                     order: "job_start_date desc, id desc",
//                     limit: 1000,
//                 }
//             );
//
//         } catch (error) {
//             console.error("Could not load employee experiences:", error);
//
//             this.notification.add(
//                 "Unable to load employee experiences. Check your access rights.",
//                 {type: "danger"}
//             );
//
//         } finally {
//             this.state.experienceLoading = false;
//         }
//     }
//
//     // --------------------------------------------------
//     // EXPERIENCE: CREATE NEW
//     // --------------------------------------------------
//
//     openNewExperienceForm() {
//         if (!this.state.selectedEmployee) {
//             this.notification.add(
//                 "Please select an employee first.",
//                 {type: "warning"}
//             );
//             return;
//         }
//
//         // false/null means the native form opens a new record.
//         this.state.editingExperienceId = null;
//     }
//
//     // --------------------------------------------------
//     // EXPERIENCE: EDIT EXISTING
//     // --------------------------------------------------
//
//     openEditExperienceForm(experience) {
//         if (!experience || !experience.id) {
//             return;
//         }
//
//         // The native form will load this existing record.
//         this.state.editingExperienceId = experience.id;
//     }
//
//     // --------------------------------------------------
//     // EXPERIENCE: NATIVE FORM SAVE CALLBACK
//     // --------------------------------------------------
//
//     async onExperienceSaved() {
//         // Called by Odoo only after a successful save.
//         await this.loadExperiences();
//
//         this.notification.add(
//             "Experience record saved successfully.",
//             {type: "success"}
//         );
//
//         // Return the form to new-record mode after saving.
//         this.state.editingExperienceId = null;
//     }
//
//     // --------------------------------------------------
//     // EXPERIENCE: DELETE
//     // --------------------------------------------------
//
//     async deleteExperience(experience) {
//         const confirmed = window.confirm(
//             "Are you sure you want to delete this experience record?"
//         );
//
//         if (!confirmed) {
//             return;
//         }
//
//         try {
//             await this.orm.unlink(
//                 "employee.experience",
//                 [experience.id]
//             );
//
//             this.notification.add(
//                 "Experience record deleted successfully.",
//                 {type: "success"}
//             );
//
//             // If the deleted record was being edited, reset the form.
//             if (this.state.editingExperienceId === experience.id) {
//                 this.state.editingExperienceId = null;
//             }
//
//             await this.loadExperiences();
//
//         } catch (error) {
//             console.error("Could not delete experience:", error);
//
//             this.notification.add(
//                 error.message || "Unable to delete the experience record.",
//                 {type: "danger"}
//             );
//         }
//     }
// }
//
// registry.category("actions").add(
//     "egp_hr.employee_management",
//     EmployeeManagement
// );
