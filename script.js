/* -----------------
   ES6 Classes
------------------*/
class Student {
  constructor({ id = null, name, section, marks }) {
    this.id = id;
    this.name = name;
    this.section = section;
    this.marks = marks; // { math, science, english }
  }
}

class Result {
  static computeTotal(marks) {
    return Number(marks.math) + Number(marks.science) + Number(marks.english);
  }

  static computeGrade(total) {
    const avg = total / 3;
    if (avg >= 85) return "A";
    if (avg >= 70) return "B";
    return "C";
  }
}

/* -----------------
   Global State & Elements
------------------*/
const baseURL = "http://localhost:3000";
const resource = "students";

const state = { students: [] };

const el = {
  form: document.getElementById("studentForm"),
  name: document.getElementById("name"),
  section: document.getElementById("section"),
  math: document.getElementById("math"),
  science: document.getElementById("science"),
  english: document.getElementById("english"),
  editingId: document.getElementById("editingId"),
  submitBtn: document.getElementById("submitBtn"),
  resetBtn: document.getElementById("resetBtn"),
  tableBody: document.querySelector("#studentsTable tbody"),
  notifier: document.getElementById("notifier"),
  searchInput: document.getElementById("searchInput"),
  filterSection: document.getElementById("filterSection"),
};

/* -----------------
   Helper: Notification Box
------------------*/
function notify(msg, timeout = 3000) {
  el.notifier.textContent = msg;
  el.notifier.style.display = "block";
  setTimeout(() => (el.notifier.style.display = "none"), timeout);
}

/* -----------------
   Fetch Wrapper
------------------*/
async function http(path = "", options = {}) {
  try {
    const res = await fetch(baseURL + path, options);
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`${res.status} ${res.statusText} - ${errText}`);
    }
    return res.json();
  } catch (err) {
    throw err;
  }
}

/* -----------------
   CRUD Operations
------------------*/
async function loadStudents() {
  try {
    const data = await http("/" + resource);
    state.students = data;
    renderTable();
  } catch (err) {
    notify("Failed to load students: " + err.message);
  }
}

async function createStudent(student) {
  try {
    const created = await http("/" + resource, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(student),
    });

    state.students.push(created);
    renderTable();
    notify("Student added successfully");
  } catch (err) {
    notify("Create failed: " + err.message);
  }
}

async function updateStudent(id, payload) {
  try {
    const updated = await http(`/${resource}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const idx = state.students.findIndex((s) => s.id === id);
    if (idx > -1) state.students[idx] = updated;

    renderTable();
    notify("Student updated successfully");
  } catch (err) {
    notify("Update failed: " + err.message);
  }
}

async function deleteStudent(id) {
  try {
    await fetch(baseURL + `/${resource}/${id}`, { method: "DELETE" });

    state.students = state.students.filter((s) => s.id !== id);
    renderTable();
    notify("Student deleted");
  } catch (err) {
    notify("Delete failed: " + err.message);
  }
}

/* -----------------
   Rendering Helpers
------------------*/
function escapeHtml(text) {
  if (typeof text !== "string") return text;
  return text.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[m]));
}

function markHTML(grade) {
  return `<span class="badge grade-${grade}">${grade}</span>`;
}

function renderTable() {
  const search = el.searchInput.value.trim().toLowerCase();
  const sectionFilter = el.filterSection.value;

  const filtered = state.students.filter((s) => {
    const matchSearch =
      !search ||
      s.name.toLowerCase().includes(search) ||
      (s.section && s.section.toLowerCase().includes(search));
    const matchSection = !sectionFilter || s.section === sectionFilter;
    return matchSearch && matchSection;
  });

  el.tableBody.innerHTML = filtered
    .map((s) => {
      const marks = s.marks || {};
      const total = s.total ?? Result.computeTotal(marks);
      const grade = s.grade ?? Result.computeGrade(total);

      return `
      <tr data-id="${s.id}">
        <td>
          <strong>${escapeHtml(s.name)}</strong>
          <span class="mini">ID: ${s.id}</span>
        </td>
        <td>${escapeHtml(s.section)}</td>
        <td>
          <span class="mini">Math: ${marks.math} | Sci: ${marks.science} | Eng: ${marks.english}</span>
        </td>
        <td>${total}</td>
        <td>${markHTML(grade)}</td>
        <td>
          <div class="btns">
            <button class="btn-edit" data-act="edit">Edit</button>
            <button class="btn-del" data-act="delete">Delete</button>
          </div>
        </td>
      </tr>
    `;
    })
    .join("");
}

/* -----------------
   Form Helpers
------------------*/
function clearForm() {
  el.name.value = "";
  el.math.value = "";
  el.science.value = "";
  el.english.value = "";
  el.section.value = "A";
  el.editingId.value = "";
  el.submitBtn.textContent = "Add Student";
}

function fillForm(student) {
  el.name.value = student.name;
  el.section.value = student.section;
  el.math.value = student.marks.math;
  el.science.value = student.marks.science;
  el.english.value = student.marks.english;
  el.editingId.value = student.id;
  el.submitBtn.textContent = "Save Changes";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* -----------------
   Event Listeners
------------------*/
el.form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = el.editingId.value ? Number(el.editingId.value) : null;

  const student = new Student({
    id,
    name: el.name.value.trim(),
    section: el.section.value,
    marks: {
      math: Number(el.math.value),
      science: Number(el.science.value),
      english: Number(el.english.value),
    },
  });

  const total = Result.computeTotal(student.marks);
  const grade = Result.computeGrade(total);
  const payload = { ...student, total, grade };

  if (id) {
    await updateStudent(id, payload);
  } else {
    await createStudent(payload);
  }

  clearForm();
});

el.resetBtn.addEventListener("click", clearForm);

// Table Actions
el.tableBody.addEventListener("click", (e) => {
  const act = e.target.dataset.act;
  if (!act) return;

  const tr = e.target.closest("tr");
  const id = Number(tr.dataset.id);
  const student = state.students.find((s) => s.id === id);

  if (act === "edit") {
    fillForm(student);
  } else if (act === "delete") {
    if (confirm("Delete this student?")) deleteStudent(id);
  }
});

// Search + Filter
el.searchInput.addEventListener("input", renderTable);
el.filterSection.addEventListener("change", renderTable);

// Initial Load
loadStudents();

// For debugging in console
window.app = { state, loadStudents };