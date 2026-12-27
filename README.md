<div align="center">

# 🔍 Student_Prep_Lens 📚

Your AI study companion for RGPV exams. Upload your material, analyze it and revise.

*Minor Project*

</div>

---

## 🗺️ At a Glance

```mermaid
flowchart LR
    A([📤 Upload]) --> B([🔎 Analyze]) --> C([🎯 Revise])
```

---

## ✨ Features

### 🏠 Landing page
- "Get Started" button and an overview of the main tools
- "How it works" flow: Upload → Analyze → Revise
- Expandable FAQ section

### 🔐 Accounts
- Login with email and password
- Error message for an incorrect email or password
- Option to create a new account
- Logout from the dashboard

### 📊 Dashboard
- Add subjects
- Subject cards with name, code and semester (for example DBMS, CS-501, Sem 5)

### 📁 Study material
- Upload PDFs (syllabus, notes and previous year papers)
- Choose the material type and unit while uploading
- Processing status for each file
- View PDFs inside the app
- Delete uploaded files

### 📝 AI summaries
- Generates short revision notes from an uploaded PDF
- Organizes notes into basics, steps and question-wise points
- Shows diagrams, such as automata, alongside the notes

### 🧠 AI quizzes
- Generates multiple-choice questions from your notes
- Choose 5, 10 or 15 questions
- Gives a score after submission
- Highlights correct and wrong answers, with explanations

### 📌 Listed on the landing page
- 📈 **PYQ Chart:** see which topics repeat the most
- 💬 **Notes Q&A:** ask questions from your own material

---

## 🚀 How to use

```mermaid
flowchart TD
    A([🔐 Create an account or log in]) --> B[📚 Add a subject and open it]
    B --> C[📤 Upload a PDF]
    C --> D{What next?}
    D -->|Summarize| E([📝 Revision notes])
    D -->|Generate Quiz| F([🧠 Practise])
```

1. Create an account or log in.
2. Add a subject and open it.
3. Upload a PDF.
4. Click **Summarize** for revision notes, or **Generate Quiz** to practise.

---

## 🗂️ Project structure (frontend)
```
client/src/
├── App.jsx
└── pages/
    ├── Auth.jsx      # Login and sign up
    └── Landing.jsx   # Landing page
```

---

## ⚠️ Note
AI-generated answers may not always be correct. Check important points against your notes or textbook.
