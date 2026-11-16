
// ==========================================
// STUDY PLANNER AND SYLLABUS TRACKER
// ==========================================

// ==========================================
// LOAD AND SAVE DATA
// ==========================================

function loadArray(key) {
    try {
        const data = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Could not load data:", error);
        return [];
    }
}

let subjects = loadArray("studySubjects");
let studySchedule = loadArray("studySchedule");

function generateId() {
    return Date.now().toString() + Math.random().toString(36).slice(2);
}

function saveData() {
    localStorage.setItem("studySubjects", JSON.stringify(subjects));
}

function saveSchedule() {
    localStorage.setItem("studySchedule", JSON.stringify(studySchedule));
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

// ==========================================
// PREPARE SAVED DATA
// ==========================================

function prepareSavedData() {
    subjects.forEach(subject => {
        if (!Array.isArray(subject.units)) {
            subject.units = [];
        }

        subject.units.forEach(unit => {
            if (!Array.isArray(unit.topics)) {
                unit.topics = [];
            }

            unit.topics.forEach(topic => {
                if (typeof topic.completed !== "boolean") {
                    topic.completed = false;
                }

                if (!("studyStart" in topic)) {
                    topic.studyStart = null;
                }

                if (!("studyEnd" in topic)) {
                    topic.studyEnd = null;
                }
            });
        });
    });

    studySchedule.forEach(task => {
        if (typeof task.completed !== "boolean") {
            task.completed = false;
        }
    });
}

prepareSavedData();

// ==========================================
// DASHBOARD
// ==========================================

function updateDashboard() {
    let totalTopics = 0;
    let completedTopics = 0;

    subjects.forEach(subject => {
        subject.units.forEach(unit => {
            totalTopics += unit.topics.length;

            unit.topics.forEach(topic => {
                if (topic.completed) {
                    completedTopics++;
                }
            });
        });
    });

    const progress = totalTopics === 0
        ? 0
        : Math.round((completedTopics / totalTopics) * 100);

    const totalSubjectsElement = document.getElementById("totalSubjects");
    const totalTopicsElement = document.getElementById("totalTopics");
    const completedTopicsElement = document.getElementById("completedTopics");
    const progressElement = document.getElementById("progressValue");
    const progressLabelElement = document.getElementById("progressLabel");
    const progressBarElement = document.getElementById("progressBar");

    if (totalSubjectsElement) {
        totalSubjectsElement.textContent = subjects.length;
    }

    if (totalTopicsElement) {
        totalTopicsElement.textContent = totalTopics;
    }

    if (completedTopicsElement) {
        completedTopicsElement.textContent = completedTopics;
    }

    if (progressElement) {
        progressElement.textContent = progress + "%";
    }

    if (progressLabelElement) {
        progressLabelElement.textContent = progress + "%";
    }

    if (progressBarElement) {
        progressBarElement.style.width = progress + "%";
    }
}

// ==========================================
// TOPIC INFORMATION
// ==========================================

let selectedTopicDetails = null;

function getSelectedTopic() {
    if (!selectedTopicDetails) return null;

    const subject = subjects.find(
        item => item.id === selectedTopicDetails.subjectId
    );

    if (!subject) return null;

    const unit = subject.units.find(
        item => item.id === selectedTopicDetails.unitId
    );

    if (!unit) return null;

    return unit.topics.find(
        item => item.id === selectedTopicDetails.topicId
    ) || null;
}

function formatDateTime(value) {
    if (!value) return "Not recorded";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not recorded";
    }

    return date.toLocaleString();
}

function calculateStudyDuration(start, end) {
    if (!start || !end) return "Not available";

    const milliseconds = new Date(end) - new Date(start);

    if (!Number.isFinite(milliseconds) || milliseconds < 0) {
        return "Not available";
    }

    const totalMinutes = Math.floor(milliseconds / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return hours + " hour(s) " + minutes + " minute(s)";
}

function createTopicInfoModal() {
    if (document.getElementById("topicInfoModal")) return;

    const modal = document.createElement("div");
    modal.id = "topicInfoModal";

    modal.style.cssText = `
        display: none;
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(0,0,0,0.6);
        align-items: center;
        justify-content: center;
        padding: 20px;
    `;

    modal.innerHTML = `
        <div style="
            background: white;
            color: #222;
            width: 100%;
            max-width: 420px;
            padding: 25px;
            border-radius: 14px;
            box-sizing: border-box;
            font-family: Arial, sans-serif;
        ">

            <h2 id="topicInfoTitle">Study Progress</h2>

            <p><strong>Started:</strong>
                <span id="topicStartTime">Not started</span>
            </p>

            <p><strong>Ended:</strong>
                <span id="topicEndTime">Not completed</span>
            </p>

            <p><strong>Total study time:</strong>
                <span id="topicDuration">Not available</span>
            </p>

            <div style="
                display: flex;
                gap: 10px;
                flex-wrap: wrap;
                margin-top: 20px;
            ">
                <button type="button" id="startTopicStudy">Start Study</button>
                <button type="button" id="endTopicStudy">End Study</button>
                <button type="button" id="closeTopicInfo">Close</button>
            </div>

        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("closeTopicInfo")
        .addEventListener("click", closeTopicInfo);

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeTopicInfo();
        }
    });

    document.getElementById("startTopicStudy")
        .addEventListener("click", function () {
            const topic = getSelectedTopic();

            if (!topic) return;

            if (topic.studyStart && !topic.studyEnd) {
                alert("This study session is already running.");
                return;
            }

            topic.studyStart = new Date().toISOString();
            topic.studyEnd = null;

            saveData();
            showTopicInfo();
        });

    document.getElementById("endTopicStudy")
        .addEventListener("click", function () {
            const topic = getSelectedTopic();

            if (!topic) return;

            if (!topic.studyStart) {
                alert("Please click Start Study first.");
                return;
            }

            if (topic.studyEnd) {
                alert("This study session has already ended.");
                return;
            }

            topic.studyEnd = new Date().toISOString();

            saveData();
            showTopicInfo();
        });
}

function openTopicInfo(subjectId, unitId, topicId) {
    selectedTopicDetails = {
        subjectId,
        unitId,
        topicId
    };

    createTopicInfoModal();
    showTopicInfo();

    document.getElementById("topicInfoModal").style.display = "flex";
}

function showTopicInfo() {
    const topic = getSelectedTopic();

    if (!topic) {
        closeTopicInfo();
        return;
    }

    document.getElementById("topicInfoTitle").textContent =
        "Study Progress";

    document.getElementById("topicStartTime").textContent =
        formatDateTime(topic.studyStart);

    document.getElementById("topicEndTime").textContent =
        formatDateTime(topic.studyEnd);

    document.getElementById("topicDuration").textContent =
        calculateStudyDuration(topic.studyStart, topic.studyEnd);

    document.getElementById("startTopicStudy").disabled =
        Boolean(topic.studyStart && !topic.studyEnd);

    document.getElementById("endTopicStudy").disabled =
        !topic.studyStart || Boolean(topic.studyEnd);
}

function closeTopicInfo() {
    const modal = document.getElementById("topicInfoModal");

    if (modal) {
        modal.style.display = "none";
    }

    selectedTopicDetails = null;
}

// ==========================================
// DISPLAY SUBJECTS AND TOPICS
// ==========================================

function displaySubjects() {
    const subjectsList = document.getElementById("subjectsList");

    if (!subjectsList) return;

    if (subjects.length === 0) {
        subjectsList.innerHTML = "<p>No subjects added yet.</p>";
        updateDashboard();
        return;
    }

    subjectsList.innerHTML = subjects.map(subject => `
        <div class="subject-card">

            <h3>${escapeHTML(subject.name)}</h3>

            <p>Total Units: ${subject.units.length}</p>

            <button type="button"
                class="delete-btn"
                data-subject="${escapeHTML(subject.id)}">
                Delete Subject
            </button>

            ${subject.units.map(unit => `
                <div class="unit-section">

                    <h4>${escapeHTML(unit.name)}</h4>

                    ${unit.topics.map(topic => `
                        <div class="topic-item">

                            <input type="checkbox"
                                aria-label="Mark topic as completed"
                                data-subject="${escapeHTML(subject.id)}"
                                data-unit="${escapeHTML(unit.id)}"
                                data-topic="${escapeHTML(topic.id)}"
                                ${topic.completed ? "checked" : ""}>

                            <span class="${topic.completed ? "completed" : ""}">
                                ${escapeHTML(topic.name)}
                            </span>

                            <button type="button"
                                class="info-btn"
                                data-subject="${escapeHTML(subject.id)}"
                                data-unit="${escapeHTML(unit.id)}"
                                data-topic="${escapeHTML(topic.id)}">
                                Info
                            </button>

                        </div>
                    `).join("")}

                    <form class="topic-form"
                        data-subject="${escapeHTML(subject.id)}"
                        data-unit="${escapeHTML(unit.id)}">

                        <input type="text"
                            name="topicName"
                            placeholder="Enter lesson or topic name"
                            required>

                        <button type="submit">Add Topic</button>

                    </form>

                </div>
            `).join("")}

        </div>
    `).join("");

    updateDashboard();
}

// ==========================================
// ADD SUBJECT
// ==========================================

const subjectForm = document.getElementById("subjectForm");

if (subjectForm) {
    subjectForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const name = document.getElementById("subjectName").value.trim();
        const count = Number(document.getElementById("unitCount").value);

        if (!name || !Number.isInteger(count) || count < 1 || count > 50) {
            alert("Enter a valid subject name and unit count (1-50).");
            return;
        }

        const subject = {
            id: generateId(),
            name: name,
            units: []
        };

        for (let i = 1; i <= count; i++) {
            subject.units.push({
                id: generateId(),
                name: "Unit " + i,
                topics: []
            });
        }

        subjects.push(subject);

        saveData();
        displaySubjects();
        this.reset();
    });
}

// ==========================================
// SUBJECT AND TOPIC ACTIONS
// ==========================================

const subjectsList = document.getElementById("subjectsList");

if (subjectsList) {

    subjectsList.addEventListener("submit", function (event) {
        if (!event.target.classList.contains("topic-form")) return;

        event.preventDefault();

        const subjectId = event.target.dataset.subject;
        const unitId = event.target.dataset.unit;
        const topicName = event.target.elements.topicName.value.trim();

        if (!topicName) return;

        const subject = subjects.find(item => item.id === subjectId);
        if (!subject) return;

        const unit = subject.units.find(item => item.id === unitId);
        if (!unit) return;

        unit.topics.push({
            id: generateId(),
            name: topicName,
            completed: false,
            studyStart: null,
            studyEnd: null
        });

        saveData();
        displaySubjects();
    });

    subjectsList.addEventListener("change", function (event) {
        if (event.target.type !== "checkbox") return;

        const subject = subjects.find(
            item => item.id === event.target.dataset.subject
        );

        if (!subject) return;

        const unit = subject.units.find(
            item => item.id === event.target.dataset.unit
        );

        if (!unit) return;

        const topic = unit.topics.find(
            item => item.id === event.target.dataset.topic
        );

        if (!topic) return;

        topic.completed = event.target.checked;

        saveData();
        displaySubjects();
    });

    subjectsList.addEventListener("click", function (event) {
        const infoButton = event.target.closest(".info-btn");

        if (infoButton) {
            openTopicInfo(
                infoButton.dataset.subject,
                infoButton.dataset.unit,
                infoButton.dataset.topic
            );
            return;
        }

        const deleteButton = event.target.closest(".delete-btn");

        if (!deleteButton) return;

        const subjectId = deleteButton.dataset.subject;

        if (confirm("Are you sure you want to delete this subject?")) {
            subjects = subjects.filter(
                subject => subject.id !== subjectId
            );

            saveData();
            displaySubjects();
        }
    });
}

// ==========================================
// DAILY STUDY SCHEDULE
// ==========================================

function getTodayDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// ==========================================
// DISPLAY SCHEDULE AND TIMERS
// ==========================================

function displaySchedule() {
    const scheduleList = document.getElementById("scheduleList");

    if (!scheduleList) return;

    if (studySchedule.length === 0) {
        scheduleList.innerHTML = "<p>No study tasks scheduled yet.</p>";
        return;
    }

    scheduleList.innerHTML = studySchedule.map(task => `
        <div class="schedule-task ${task.completed ? "completed" : ""}">

            <div class="schedule-task-content">

                <div class="schedule-details">

                    <strong>${escapeHTML(task.subject)}</strong>

                    <p>Topic: ${escapeHTML(task.topic)}</p>

                    <p>Date: ${escapeHTML(task.date)}</p>

                    <p>Time: ${escapeHTML(task.start)} - ${escapeHTML(task.end)}</p>

                    <p class="schedule-status"
                        data-status="${escapeHTML(task.id)}">
                        Status: Checking...
                    </p>

                </div>

                <div class="schedule-timer"
                    data-date="${escapeHTML(task.date)}"
                    data-start="${escapeHTML(task.start)}"
                    data-end="${escapeHTML(task.end)}"
                    data-timer="${escapeHTML(task.id)}">

                    <strong class="timer-value">--:--:--</strong>

                    <span class="timer-label">Loading...</span>

                    <div class="timer-progress">
                        <div class="timer-progress-fill"></div>
                    </div>

                </div>

            </div>

            <div class="schedule-actions">

                <button type="button"
                    class="complete-btn"
                    data-task="${escapeHTML(task.id)}">
                    ${task.completed ? "Mark Pending" : "Mark Completed"}
                </button>

                <button type="button"
                    class="delete-task-btn"
                    data-task="${escapeHTML(task.id)}">
                    Delete
                </button>

            </div>

        </div>
    `).join("");

    updateScheduleTimers();
}

function updateScheduleTimers() {
    const now = new Date();

    document.querySelectorAll(".schedule-timer").forEach(timer => {
        const date = timer.dataset.date;
        const start = timer.dataset.start;
        const end = timer.dataset.end;
        const taskId = timer.dataset.timer;

        const task = studySchedule.find(item => item.id === taskId);
        if (!task) return;

        const timerValue = timer.querySelector(".timer-value");
        const timerLabel = timer.querySelector(".timer-label");
        const progressFill = timer.querySelector(".timer-progress-fill");

        const statusElement = document.querySelector(
            `[data-status="${taskId}"]`
        );

        timer.classList.remove(
            "timer-upcoming",
            "timer-active",
            "timer-finished",
            "timer-completed"
        );

        if (task.completed) {
            timer.classList.add("timer-completed");

            timerValue.textContent = "DONE";
            timerLabel.textContent = "Completed";
            progressFill.style.width = "100%";

            if (statusElement) {
                statusElement.textContent = "Status: Completed";
            }

            return;
        }

        const startTime = new Date(`${date}T${start}:00`);
        const endTime = new Date(`${date}T${end}:00`);

        if (
            Number.isNaN(startTime.getTime()) ||
            Number.isNaN(endTime.getTime()) ||
            endTime <= startTime
        ) {
            timerValue.textContent = "--:--:--";
            timerLabel.textContent = "Invalid time";
            return;
        }

        let difference;
        let label;
        let status;

        if (now < startTime) {
            difference = startTime - now;
            label = "Starts in";
            status = "Upcoming";

            timer.classList.add("timer-upcoming");
            progressFill.style.width = "0%";

        } else if (now < endTime) {
            difference = endTime - now;
            label = "Remaining";
            status = "In Progress";

            timer.classList.add("timer-active");

            const totalDuration = endTime - startTime;
            const elapsed = now - startTime;
            const percentage = (elapsed / totalDuration) * 100;

            progressFill.style.width = `${percentage}%`;

        } else {
            difference = 0;
            label = "Time finished";
            status = "Finished";

            timer.classList.add("timer-finished");
            progressFill.style.width = "100%";
        }

        const totalSeconds = Math.floor(difference / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        timerValue.textContent =
            `${String(hours).padStart(2, "0")}:` +
            `${String(minutes).padStart(2, "0")}:` +
            `${String(seconds).padStart(2, "0")}`;

        timerLabel.textContent = label;

        if (statusElement) {
            statusElement.textContent = `Status: ${status}`;
        }
    });
}

if (!displaySchedule.timerInterval) {
    displaySchedule.timerInterval = setInterval(updateScheduleTimers, 1000);
}

// ==========================================
// ADD SCHEDULE
// ==========================================

const scheduleForm = document.getElementById("scheduleForm");

if (scheduleForm) {
    scheduleForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const date = document.getElementById("studyDate").value;
        const subject = document.getElementById("scheduleSubject").value.trim();
        const topic = document.getElementById("scheduleTopic").value.trim();
        const start = document.getElementById("startTime").value;
        const end = document.getElementById("endTime").value;

        if (!date || !subject || !topic || !start || !end) {
            alert("Please fill in all the fields.");
            return;
        }

        if (end <= start) {
            alert("End time must be later than start time.");
            return;
        }

        studySchedule.push({
            id: generateId(),
            date,
            subject,
            topic,
            start,
            end,
            completed: false
        });

        saveSchedule();
        displaySchedule();

        this.reset();

        const dateInput = document.getElementById("studyDate");

        if (dateInput) {
            dateInput.value = getTodayDate();
        }
    });
}

// ==========================================
// COMPLETE OR DELETE SCHEDULE
// ==========================================

const scheduleList = document.getElementById("scheduleList");

if (scheduleList) {
    scheduleList.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-task]");

        if (!button) return;

        const taskId = button.dataset.task;

        if (button.classList.contains("complete-btn")) {
            const task = studySchedule.find(item => item.id === taskId);

            if (task) {
                task.completed = !task.completed;
            }

        } else if (button.classList.contains("delete-task-btn")) {
            studySchedule = studySchedule.filter(
                item => item.id !== taskId
            );

        } else {
            return;
        }

        saveSchedule();
        displaySchedule();
    });
}

// ==========================================
// EXPORT PDF REPORT AND BACKUP
// ==========================================

const exportPDFButton = document.getElementById("exportPDF");

if (exportPDFButton) {
    exportPDFButton.addEventListener("click", function () {

        if (!window.jspdf) {
            alert("PDF library not loaded. Check your internet connection.");
            return;
        }

        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();

            let y = 20;

            const savedSubjects = subjects;
            const savedSchedule = studySchedule;

            function addText(text, indent = 0, size = 10, bold = false) {

                doc.setFont("helvetica", bold ? "bold" : "normal");
                doc.setFontSize(size);

                const lines = doc.splitTextToSize(
                    String(text),
                    180 - indent
                );

                lines.forEach(line => {

                    if (y > 275) {
                        doc.addPage();
                        y = 20;
                    }

                    doc.text(line, 15 + indent, y);
                    y += 6;
                });

                y += 2;
            }

            addText("STUDY PLANNER REPORT", 0, 18, true);
            addText("Generated on: " + new Date().toLocaleString());

            let totalTopics = 0;
            let completedTopics = 0;

            savedSubjects.forEach(subject => {
                (subject.units || []).forEach(unit => {
                    (unit.topics || []).forEach(topic => {
                        totalTopics++;

                        if (topic.completed) {
                            completedTopics++;
                        }
                    });
                });
            });

            const progress = totalTopics === 0
                ? 0
                : Math.round((completedTopics / totalTopics) * 100);

            addText("OVERALL STUDY SUMMARY", 0, 14, true);
            addText("Total Subjects: " + savedSubjects.length);
            addText("Total Topics: " + totalTopics);
            addText("Completed Topics: " + completedTopics);
            addText("Pending Topics: " + (totalTopics - completedTopics));
            addText("Overall Syllabus Progress: " + progress + "%");

            addText("SUBJECT-WISE DETAILS", 0, 14, true);

            if (savedSubjects.length === 0) {
                addText("No subjects have been added.");
            }

            savedSubjects.forEach((subject, index) => {

                addText((index + 1) + ". " + subject.name, 0, 12, true);

                (subject.units || []).forEach(unit => {

                    addText(unit.name, 5, 11, true);

                    if (!unit.topics || unit.topics.length === 0) {
                        addText("No topics added.", 10);
                    }

                    (unit.topics || []).forEach(topic => {

                        addText("Topic: " + topic.name, 10);

                        addText(
                            "Status: " + (topic.completed ? "Completed" : "Pending"),
                            15
                        );

                        addText("Started: " + (topic.studyStart || "Not recorded"), 15);
                        addText("Ended: " + (topic.studyEnd || "Not recorded"), 15);
                    });
                });

                y += 4;
            });

            addText("DAILY STUDY SCHEDULE", 0, 14, true);

            if (savedSchedule.length === 0) {
                addText("No study tasks scheduled.");
            }

            savedSchedule.forEach((task, index) => {

                addText((index + 1) + ". " + task.subject, 0, 11, true);
                addText("Topic: " + task.topic, 5);
                addText("Date: " + task.date, 5);
                addText("Time: " + task.start + " - " + task.end, 5);

                addText(
                    "Status: " + (task.completed ? "Completed" : "Pending"),
                    5
                );

                y += 3;
            });

            // ==========================================
            // ADD RESTORABLE BACKUP DATA TO PDF
            // ==========================================

            const backupData = {
                format: "study-planner-pdf-backup",
                version: 1,
                exportedAt: new Date().toISOString(),
                subjects: subjects,
                schedule: studySchedule
            };

            const jsonString = JSON.stringify(backupData);

            const bytes = new TextEncoder().encode(jsonString);
            let binary = "";

            bytes.forEach(byte => {
                binary += String.fromCharCode(byte);
            });

            const encodedBackup = btoa(binary);

            doc.addPage();

            doc.setFont("helvetica", "bold");
            doc.setFontSize(12);
            doc.text("STUDY PLANNER RESTORATION DATA", 15, 20);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(8);
            doc.text(
                "Keep this section intact to restore your data.",
                15,
                28
            );

            let backupY = 40;

            doc.setFontSize(5);

            doc.text("STUDY_PLANNER_BACKUP_START", 15, backupY);
            backupY += 4;

            for (let i = 0; i < encodedBackup.length; i += 100) {

                if (backupY > 280) {
                    doc.addPage();
                    backupY = 20;
                    doc.setFontSize(5);
                }

                doc.text(encodedBackup.slice(i, i + 100), 15, backupY);
                backupY += 3;
            }

            if (backupY > 280) {
                doc.addPage();
                backupY = 20;
            }

            doc.text("STUDY_PLANNER_BACKUP_END", 15, backupY);

            // ==========================================
            // ADD PAGE NUMBERS
            // ==========================================

            const pageCount = doc.internal.getNumberOfPages();

            for (let i = 1; i <= pageCount; i++) {

                doc.setPage(i);
                doc.setFontSize(9);

                doc.text(
                    "Study Planner Report | Page " + i + " of " + pageCount,
                    105,
                    290,
                    { align: "center" }
                );
            }

            doc.save("Study-Planner-Report.pdf");

            alert("Your study report and PDF backup have been downloaded!");

        } catch (error) {

            console.error("PDF Export Error:", error);

            alert("PDF download failed. Open the browser console to check the error.");
        }
    });
}

// ==========================================
// IMPORT PDF BACKUP
// ==========================================

const importButton = document.getElementById("importData");
const importFile = document.getElementById("importFile");

if (importButton && importFile) {

    importButton.addEventListener("click", function () {
        importFile.click();
    });

    importFile.addEventListener("change", async function (event) {

        const file = event.target.files[0];

        if (!file) return;

        try {

            if (!file.name.toLowerCase().endsWith(".pdf")) {
                throw new Error("Please select a PDF backup file.");
            }

            await loadExternalScript(
                "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
                () => Boolean(window.pdfjsLib)
            );

            const pdfjs = window.pdfjsLib;

            pdfjs.GlobalWorkerOptions.workerSrc =
                "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

            const pdf = await pdfjs.getDocument({
                data: await file.arrayBuffer()
            }).promise;

            let fullText = "";

            for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {

                const page = await pdf.getPage(pageNumber);
                const content = await page.getTextContent();

                fullText += content.items
                    .map(item => item.str)
                    .join(" ") + "\n";
            }

            const startMarker = "STUDY_PLANNER_BACKUP_START";
            const endMarker = "STUDY_PLANNER_BACKUP_END";

            const startIndex = fullText.indexOf(startMarker);
            const endIndex = fullText.indexOf(endMarker);

            if (
                startIndex === -1 ||
                endIndex === -1 ||
                endIndex <= startIndex
            ) {
                throw new Error(
                    "This PDF does not contain valid Study Planner backup data."
                );
            }

            const encodedBackup = fullText
                .slice(
                    startIndex + startMarker.length,
                    endIndex
                )
                .replace(/\s/g, "");

            const binary = atob(encodedBackup);

            const bytes = Uint8Array.from(
                binary,
                char => char.charCodeAt(0)
            );

            const jsonString = new TextDecoder().decode(bytes);

            const backup = JSON.parse(jsonString);

            if (
                !backup ||
                backup.format !== "study-planner-pdf-backup" ||
                backup.version !== 1 ||
                !Array.isArray(backup.subjects) ||
                !Array.isArray(backup.schedule)
            ) {
                throw new Error("Invalid Study Planner backup.");
            }

            if (
                !confirm(
                    "Import this PDF backup? Your current subjects and schedule will be replaced."
                )
            ) {
                return;
            }

            subjects = backup.subjects;
            studySchedule = backup.schedule;

            prepareSavedData();

            saveData();
            saveSchedule();

            alert("Your PDF backup has been successfully restored!");

            location.reload();

        } catch (error) {

            console.error("PDF Import Error:", error);

            alert(
                error.message ||
                "Could not restore data from this PDF."
            );

        } finally {

            event.target.value = "";
        }
    });
}

// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

const navigationLinks = document.querySelectorAll(".nav-link");

navigationLinks.forEach(link => {
    link.addEventListener("click", function () {
        navigationLinks.forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");
    });
});

// ==========================================
// STUDY MATERIAL ANALYSIS AND SCHEDULE BUILDER
// ==========================================

let generatedAnalysisTasks = [];
let selectedAnalysisFile = null;

function loadExternalScript(url, readyCheck) {
    return new Promise((resolve, reject) => {
        if (readyCheck()) return resolve();

        const existing = document.querySelector(
            `script[data-library-url="${url}"]`
        );

        if (existing) {
            existing.addEventListener("load", resolve, { once: true });
            existing.addEventListener("error", reject, { once: true });
            return;
        }

        const script = document.createElement("script");
        script.src = url;
        script.async = true;
        script.dataset.libraryUrl = url;
        script.onload = resolve;

        script.onerror = () => reject(
            new Error("Could not load a document-reading library. Check your internet connection.")
        );

        document.head.appendChild(script);
    });
}

// ==========================================
// EXTRACT TEXT FROM UPLOADED FILES
// ==========================================

async function extractStudyText(file) {
    const name = file.name.toLowerCase();

    if (name.endsWith(".txt")) {
        return await file.text();
    }

    if (name.endsWith(".pdf")) {
        await loadExternalScript(
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
            () => Boolean(window.pdfjsLib)
        );

        const pdfjs = window.pdfjsLib;

        pdfjs.GlobalWorkerOptions.workerSrc =
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

        const pdf = await pdfjs.getDocument({
            data: await file.arrayBuffer()
        }).promise;

        let fullText = "";

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
            const page = await pdf.getPage(pageNumber);
            const content = await page.getTextContent();

            fullText += content.items.map(item => item.str).join(" ") + "\n";
        }

        if (!fullText.trim()) {
            throw new Error(
                "No selectable text was found in this PDF. If it is a scanned PDF, upload clear page photos instead."
            );
        }

        return fullText;
    }

    if (name.endsWith(".docx")) {
        await loadExternalScript(
            "https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js",
            () => Boolean(window.mammoth)
        );

        const result = await window.mammoth.extractRawText({
            arrayBuffer: await file.arrayBuffer()
        });

        return result.value || "";
    }

    if (file.type.startsWith("image/")) {
        await loadExternalScript(
            "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js",
            () => Boolean(window.Tesseract)
        );

        const result = await window.Tesseract.recognize(file, "eng");

        return result.data.text || "";
    }

    throw new Error(
        "Unsupported file. Please upload a PDF, DOCX, TXT, JPG, PNG, or WEBP file."
    );
}

// ==========================================
// IDENTIFY STUDY TOPICS
// ==========================================

function findStudyTopics(text) {
    const cleaned = text
        .replace(/\r/g, "\n")
        .replace(/[\t•●▪]/g, " ")
        .replace(/\u00a0/g, " ");

    let candidates = cleaned.split("\n")
        .map(line => line.replace(/\s+/g, " ").trim())
        .filter(line => line.length >= 4 && line.length <= 110);

    const headingPattern =
        /^(unit\s+\w+|chapter\s+\w+|module\s+\w+|\d+(?:\.\d+)*[.)]?\s+.{3,}|[A-Z][A-Z0-9 &(),:/-]{5,})$/i;

    let topics = candidates.filter(line =>
        headingPattern.test(line) &&
        !/^(page\s+\d+|contents|index|references|bibliography)$/i.test(line)
    );

    if (topics.length < 3) {
        topics = cleaned
            .split(/(?<=[.!?])\s+|\n+/)
            .map(sentence => sentence.replace(/\s+/g, " ").trim())
            .filter(sentence => sentence.length >= 25 && sentence.length <= 100)
            .map(sentence => sentence.replace(/[.!?]+$/, ""));
    }

    const seen = new Set();

    return topics.filter(topic => {
        const key = topic.toLowerCase()
            .replace(/[^a-z0-9]+/g, " ")
            .trim();

        if (!key || seen.has(key)) return false;

        seen.add(key);
        return true;
    }).slice(0, 18);
}

// ==========================================
// DATE AND TIME HELPERS
// ==========================================

function dateAfterDays(dateString, days) {
    const date = new Date(`${dateString}T12:00:00`);

    date.setDate(date.getDate() + days);

    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addMinutesToTime(timeString, minutesToAdd) {
    const [hours, minutes] = timeString.split(":").map(Number);

    const total = (hours * 60 + minutes + minutesToAdd) % (24 * 60);

    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

// ==========================================
// DISPLAY GENERATED ANALYSIS TASKS
// ==========================================

function renderGeneratedAnalysisTasks() {
    const list = document.getElementById("analysisTopicList");
    const count = document.getElementById("analysisTopicCount");
    const results = document.getElementById("analysisResults");

    if (!list || !count || !results) return;

    count.textContent = `${generatedAnalysisTasks.length} topics`;

    results.hidden = generatedAnalysisTasks.length === 0;

    list.innerHTML = generatedAnalysisTasks.map((task, index) => `
        <div class="analysis-topic-row" data-analysis-row="${index}">

            <input type="text"
                class="generated-topic"
                data-index="${index}"
                value="${escapeHTML(task.topic)}"
                aria-label="Topic name">

            <input type="date"
                class="generated-date"
                data-index="${index}"
                value="${escapeHTML(task.date)}"
                aria-label="Study date">

            <input type="time"
                class="generated-start"
                data-index="${index}"
                value="${escapeHTML(task.start)}"
                aria-label="Start time">

            <input type="time"
                class="generated-end"
                data-index="${index}"
                value="${escapeHTML(task.end)}"
                aria-label="End time">

            <button type="button"
                class="remove-generated-task"
                data-index="${index}">
                Remove
            </button>

        </div>
    `).join("");
}

// ==========================================
// ANALYSIS FILE INPUT
// ==========================================

const analysisFileInput = document.getElementById("analysisFile");
const analysisFileName = document.getElementById("analysisFileName");
const analyzeMaterialButton = document.getElementById("analyzeMaterial");
const analysisMessage = document.getElementById("analysisMessage");

if (analysisFileInput) {
    analysisFileInput.addEventListener("change", function () {
        selectedAnalysisFile = this.files[0] || null;

        if (analysisFileName) {
            analysisFileName.textContent = selectedAnalysisFile
                ? selectedAnalysisFile.name
                : "No file selected";
        }
    });
}

// ==========================================
// ANALYSE MATERIAL AND GENERATE SCHEDULE
// ==========================================

if (analyzeMaterialButton) {
    analyzeMaterialButton.addEventListener("click", async function () {

        const file = selectedAnalysisFile;

        const subjectInput = document.getElementById("analysisSubject");
        const dateInput = document.getElementById("analysisStartDate");
        const endDateInput = document.getElementById("analysisEndDate");
        const timeInput = document.getElementById("analysisStartTime");
        const minutesInput = document.getElementById("analysisMinutes");

        const subject = subjectInput.value.trim() || "Study Material";
        const startDate = dateInput.value;
        const endDate = endDateInput ? endDateInput.value : "";
        const startTime = timeInput.value || "17:00";
        const duration = Number(minutesInput.value);

        if (!file) {
            analysisMessage.textContent = "Please choose a file first.";
            return;
        }

        if (!startDate || !endDate) {
            analysisMessage.textContent =
                "Please select both Start Date and End Date.";
            return;
        }

        if (endDate < startDate) {
            analysisMessage.textContent =
                "End Date must be on or after Start Date.";
            return;
        }

        if (!Number.isInteger(duration) || duration < 15 || duration > 180) {
            analysisMessage.textContent =
                "Choose a topic duration between 15 and 180 minutes.";
            return;
        }

        this.disabled = true;
        this.textContent = "Connecting to Gemini AI...";

        analysisMessage.textContent =
            "Reading your study material...";

        try {

            const materialText = await extractStudyText(file);

            if (!materialText || !materialText.trim()) {
                throw new Error("No readable text found in the uploaded file.");
            }

            analysisMessage.textContent =
                "Sending material to Gemini AI. Please wait...";

            const response = await fetch(
                "http://127.0.0.1:5000/generate-study-plan",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        subject: subject,
                        material_text: materialText,
                        start_date: startDate,
                        end_date: endDate,
                        start_time: startTime,
                        minutes_per_topic: duration
                    })
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.error || "Could not generate the study plan."
                );
            }

            generatedAnalysisTasks = result.schedule.map(task => ({
                subject: task.subject,
                topic: task.topic,
                date: task.date,
                start: task.start,
                end: task.end
            }));

            renderGeneratedAnalysisTasks();

            if (result.ai_used) {

                analysisMessage.textContent =
                    `Gemini AI successfully identified ${result.topics_found} topics and scheduled ${result.topics_scheduled} topics using ${result.model}.`;

            } else {

                analysisMessage.textContent =
                    `Schedule generated using the built-in fallback. ${result.warning || ""}`;
            }

            if (result.topics_remaining > 0) {
                analysisMessage.textContent +=
                    ` ${result.topics_remaining} topics could not fit in the selected date range.`;
            }

        } catch (error) {

            console.error("Gemini Study Plan Error:", error);

            generatedAnalysisTasks = [];

            renderGeneratedAnalysisTasks();

            analysisMessage.textContent =
                error.message || "Something went wrong while generating the schedule.";

        } finally {

            this.disabled = false;
            this.textContent = "Analyse Material & Generate Schedule";
        }
    });
}

// ==========================================
// EDIT GENERATED TOPICS
// ==========================================

const analysisTopicList = document.getElementById("analysisTopicList");

if (analysisTopicList) {

    analysisTopicList.addEventListener("input", function (event) {

        const index = Number(event.target.dataset.index);

        if (!Number.isInteger(index) || !generatedAnalysisTasks[index]) {
            return;
        }

        if (event.target.classList.contains("generated-topic")) {
            generatedAnalysisTasks[index].topic = event.target.value;
        }

        if (event.target.classList.contains("generated-date")) {
            generatedAnalysisTasks[index].date = event.target.value;
        }

        if (event.target.classList.contains("generated-start")) {
            generatedAnalysisTasks[index].start = event.target.value;
        }

        if (event.target.classList.contains("generated-end")) {
            generatedAnalysisTasks[index].end = event.target.value;
        }
    });

    analysisTopicList.addEventListener("click", function (event) {

        const removeButton = event.target.closest(".remove-generated-task");

        if (!removeButton) return;

        generatedAnalysisTasks.splice(
            Number(removeButton.dataset.index),
            1
        );

        renderGeneratedAnalysisTasks();
    });
}

// ==========================================
// ADD GENERATED TASKS TO DAILY SCHEDULE
// ==========================================

const addGeneratedScheduleButton =
    document.getElementById("addGeneratedSchedule");

if (addGeneratedScheduleButton) {

    addGeneratedScheduleButton.addEventListener("click", function () {

        if (!generatedAnalysisTasks.length) return;

        for (const task of generatedAnalysisTasks) {

            if (
                !task.topic.trim() ||
                !task.date ||
                !task.start ||
                !task.end ||
                task.end <= task.start
            ) {
                alert(
                    "Please check every topic, date, and time. End time must be later than start time."
                );
                return;
            }
        }

        generatedAnalysisTasks.forEach(task => {

            studySchedule.push({
                id: generateId(),
                date: task.date,
                subject: task.subject,
                topic: task.topic.trim(),
                start: task.start,
                end: task.end,
                completed: false
            });
        });

        saveSchedule();
        displaySchedule();

        alert(
            "Your generated study plan has been added to Daily Study Schedule."
        );

        generatedAnalysisTasks = [];

        renderGeneratedAnalysisTasks();

        document.getElementById("schedule").scrollIntoView({
            behavior: "smooth"
        });
    });
}

// ==========================================
// DEFAULT ANALYSIS DATES
// ==========================================

const analysisStartDateInput =
    document.getElementById("analysisStartDate");

const analysisEndDateInput =
    document.getElementById("analysisEndDate");

if (analysisStartDateInput && analysisEndDateInput) {

    const today = getTodayDate();

    analysisStartDateInput.value = today;

    analysisEndDateInput.value = dateAfterDays(today, 6);

    analysisEndDateInput.min = today;

    analysisStartDateInput.addEventListener("change", function () {

        analysisEndDateInput.min = this.value;

        if (analysisEndDateInput.value < this.value) {
            analysisEndDateInput.value = this.value;
        }
    });
}

// ==========================================
// INITIALIZE APPLICATION
// ==========================================

const studyDateInput = document.getElementById("studyDate");

if (studyDateInput) {
    studyDateInput.value = getTodayDate();
}

displaySubjects();
displaySchedule();
updateDashboard();
