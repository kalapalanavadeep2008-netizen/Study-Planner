# 📚 Study Planner and Syllabus Tracker

A web-based application designed to help students organize their subjects, manage their syllabus, track study progress, and create effective daily study schedules. It also integrates Google Gemini AI to generate study plans from uploaded learning materials.

## 🚀 Features

- **Subject Management:** Add and organize subjects, units, and topics.
- **Syllabus Tracking:** Track completed and pending topics.
- **Progress Dashboard:** Monitor overall syllabus completion through progress indicators.
- **Daily Study Schedule:** Create and manage personalized study sessions.
- **Study Timer:** Monitor study sessions with countdown timers.
- **Study History:** Record topic study start and end times.
- **AI-Based Study Planning:** Generate study plans using Google Gemini.
- **Document Analysis:** Extract text from PDF, Word, and image files.
- **PDF Export:** Download study reports as PDF files.
- **PDF Backup and Restoration:** Export and restore subjects, topics, progress, and schedules.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Webpage structure |
| CSS3 | Styling and layout |
| JavaScript | Frontend functionality |
| Python | Backend programming |
| Flask | Backend framework |
| Google Gemini API | AI-powered study plan generation |
| Local Storage | Browser-based data storage |
| PDF.js | PDF text extraction |
| Mammoth.js | Word document text extraction |
| Tesseract.js | Image text extraction |
| jsPDF | PDF report generation |

## 🤖 AI Integration

This project integrates **Google Gemini 3.5 Flash-Lite** through the Gemini API.

The AI-powered workflow:

1. The user uploads study material.
2. The application extracts text from the uploaded document.
3. Extracted content is sent to the Python Flask backend.
4. Gemini analyzes the study material and identifies topics.
5. The backend generates a study schedule.
6. Users can review, edit, and add generated tasks to their daily schedule.

A fallback topic-extraction mechanism is also implemented if the AI service is unavailable.

## 📂 Project Structure

```text
Study-Planner-Updated/
│
├── index.html          # Main webpage
├── style.css           # Application styling
├── script.js           # Frontend functionality
├── app.py              # Flask backend and Gemini integration
├── .gitignore          # Files excluded from Git
├── .env                # API credentials (not uploaded)
└── README.md            # Project documentation
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the project folder

```bash
cd Study-Planner-Updated
```

### 3. Install Python dependencies

```bash
python -m pip install flask google-genai python-dotenv flask-cors
```

### 4. Configure the Gemini API key

Create a `.env` file in the project folder and add your Gemini API key using the environment variable name expected by `app.py`.

Example:

```env
GEMINI_API_KEY=your_api_key_here
```

**Important:** Never upload your `.env` file or expose your API key on GitHub.

### 5. Start the Flask backend

Open a terminal and run:

```bash
python app.py
```

The backend will run at:

```text
http://127.0.0.1:5000
```

### 6. Start the frontend

Open another terminal in the project folder and run:

```bash
python -m http.server 5500
```

Open the application in your browser:

```text
http://localhost:5500/index.html
```

## 💾 Data Storage

The application uses browser Local Storage to save user information.

Main storage keys:

- `studySubjects` – Stores subjects, units, topics, and completion status.
- `studySchedule` – Stores daily study schedules.

Data remains available in the same browser unless its stored data is cleared.

## 🔮 Future Enhancements

- User authentication and personal accounts.
- Cloud-based data synchronization.
- Smart reminders and notifications.
- Calendar integration.
- Advanced study analytics.
- Mobile-friendly enhancements.

## 👨‍💻 Project Information

**Project Name:** Study Planner and Syllabus Tracker

**Project Type:** Web-Based Application

**AI Model:** Google Gemini 3.5 Flash-Lite

**Backend Framework:** Python Flask

## 📜 License

This project is developed for educational purposes.
