
import os
import json
import re
from flask_cors import CORS
from datetime import datetime, timedelta

from flask import Flask, jsonify, request
from dotenv import load_dotenv
from google import genai


# ----------------------------------
# INITIAL SETUP
# ----------------------------------

load_dotenv(".env")

app = Flask(__name__)
CORS(app)

api_key = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=api_key) if api_key else None

MODEL_NAME = "gemini-3.5-flash-lite"


# ----------------------------------
# HOME PAGE
# ----------------------------------

@app.route("/")
def home():
    return "Study Planner Gemini Backend is running!"


# ----------------------------------
# TEST GEMINI CONNECTION
# ----------------------------------

@app.route("/test-gemini")
def test_gemini():

    if client is None:
        return jsonify({
            "success": False,
            "error": "Gemini API key not found. Check your .env file."
        }), 500

    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents="Explain in one simple sentence why a study planner is useful."
        )

        return jsonify({
            "success": True,
            "model": MODEL_NAME,
            "response": response.text
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500


# ----------------------------------
# FALLBACK TOPIC EXTRACTION
# ----------------------------------

def extract_topics_fallback(material_text):

    topics = []

    # Divide material into separate lines and phrases
    parts = re.split(r'[\n,;]+', material_text)

    for part in parts:

        topic = part.strip()

        # Remove common unit headings
        topic = re.sub(
            r'^unit\s*\d+\s*[:.-]\s*',
            '',
            topic,
            flags=re.IGNORECASE
        )

        # Remove numbering such as 1. or 2)
        topic = re.sub(r'^\d+[\).]\s*', '', topic)

        topic = topic.strip(" .:-")

        if len(topic) > 2 and topic.lower() not in [
            item.lower() for item in topics
        ]:
            topics.append(topic)

    return topics


# ----------------------------------
# GEMINI TOPIC EXTRACTION
# ----------------------------------

def extract_topics_with_gemini(material_text, subject, capacity):

    prompt = f"""
You are an expert academic study planner.

Subject: {subject}

Analyze the following study material.

Identify important topics in their original order.

Instructions:
- Identify actual topics, units and chapters.
- Keep topic names short and clear.
- Avoid duplicate topics.
- Do not invent topics.
- Return a maximum of {capacity} topics.
- Return valid JSON only.

Required format:
{{
    "topics": [
        "Topic 1",
        "Topic 2",
        "Topic 3"
    ]
}}

Study Material:
{material_text[:30000]}
"""

    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=prompt,
        config={
            "response_mime_type": "application/json"
        }
    )

    result = json.loads(response.text)

    topics = result.get("topics", [])

    if not isinstance(topics, list):
        raise ValueError("Invalid topic format received from Gemini.")

    topics = [
        topic.strip()
        for topic in topics
        if isinstance(topic, str) and topic.strip()
    ]

    if not topics:
        raise ValueError("Gemini did not identify any topics.")

    return topics


# ----------------------------------
# GENERATE STUDY PLAN
# ----------------------------------

@app.route("/generate-study-plan", methods=["POST"])
def generate_study_plan():

    try:

        data = request.get_json(silent=True) or {}

        material_text = data.get("material_text", "").strip()

        subject = data.get(
            "subject",
            "Study Material"
        )

        start_date = data.get("start_date")
        end_date = data.get("end_date")

        start_time = data.get(
            "start_time",
            "17:00"
        )

        duration = int(
            data.get("minutes_per_topic", 45)
        )

        # --------------------------
        # VALIDATION
        # --------------------------

        if not material_text:
            return jsonify({
                "success": False,
                "error": "Study material is empty."
            }), 400

        if not start_date or not end_date:
            return jsonify({
                "success": False,
                "error": "Select both start and end dates."
            }), 400

        start = datetime.strptime(
            start_date, "%Y-%m-%d"
        ).date()

        finish = datetime.strptime(
            end_date, "%Y-%m-%d"
        ).date()

        daily_start = datetime.strptime(
            start_time, "%H:%M"
        ).time()

        if finish < start:
            return jsonify({
                "success": False,
                "error": "End date cannot be before start date."
            }), 400

        if (finish - start).days > 89:
            return jsonify({
                "success": False,
                "error": "Choose a date range of 90 days or less."
            }), 400

        if duration < 15 or duration > 180:
            return jsonify({
                "success": False,
                "error": "Topic duration must be between 15 and 180 minutes."
            }), 400

        # --------------------------
        # CALCULATE DAILY CAPACITY
        # --------------------------

        start_minutes = (
            daily_start.hour * 60 +
            daily_start.minute
        )

        available_minutes = (22 * 60) - start_minutes

        interval = duration + 15

        topics_per_day = (
            (available_minutes + 15) // interval
            if available_minutes >= duration
            else 0
        )

        if topics_per_day == 0:
            return jsonify({
                "success": False,
                "error": "Choose a start time that allows at least one study session before 10 PM."
            }), 400

        available_days = (finish - start).days + 1

        capacity = topics_per_day * available_days

        # --------------------------
        # GET TOPICS FROM GEMINI
        # --------------------------

        ai_used = False
        warning = None

        try:

            if client is None:
                raise ValueError("Gemini API key is missing.")

            topics = extract_topics_with_gemini(
                material_text,
                subject,
                capacity
            )

            ai_used = True

        except Exception as e:

            print("Gemini unavailable:", str(e))

            # Use fallback extraction
            topics = extract_topics_fallback(
                material_text
            )

            warning = (
                "Gemini was unavailable. "
                "Topics were extracted using the built-in fallback."
            )

        if not topics:
            return jsonify({
                "success": False,
                "error": "No study topics could be identified. Please check your uploaded material."
            }), 400

        # --------------------------
        # CREATE SCHEDULE
        # --------------------------

        tasks = []

        for index, topic in enumerate(topics[:capacity]):

            day_number = index // topics_per_day

            slot_number = index % topics_per_day

            study_date = start + timedelta(
                days=day_number
            )

            topic_start = (
                start_minutes +
                slot_number * interval
            )

            topic_end = topic_start + duration

            tasks.append({

                "subject": subject,

                "topic": topic,

                "date": study_date.isoformat(),

                "start": (
                    f"{topic_start // 60:02d}:"
                    f"{topic_start % 60:02d}"
                ),

                "end": (
                    f"{topic_end // 60:02d}:"
                    f"{topic_end % 60:02d}"
                )

            })

        # --------------------------
        # SEND RESPONSE
        # --------------------------

        return jsonify({

            "success": True,

            "ai_used": ai_used,

            "model": MODEL_NAME if ai_used else "Built-in fallback",

            "warning": warning,

            "topics_found": len(topics),

            "topics_scheduled": len(tasks),

            "topics_remaining": max(
                0, len(topics) - len(tasks)
            ),

            "schedule": tasks

        })

    except Exception as e:

        return jsonify({

            "success": False,

            "error": str(e)

        }), 500


# ----------------------------------
# START FLASK SERVER
# ----------------------------------

if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
