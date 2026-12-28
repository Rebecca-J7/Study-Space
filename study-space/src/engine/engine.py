import os
import json
from dotenv import load_dotenv
from google import genai
from src.storage.storage_handler import save_quiz_progress

load_dotenv()

REQUIRED_KEYS = ["visual", "auditory", "reading", "kinesthetic"]
CONFIDENCE_THRESHOLD = 60
MODEL_ID = "gemini-3.5-flash"


def get_learning_styles(scores: dict) -> list[str]:
    """Return VARK styles within 10 points of the strongest score."""
    highest_score = max(scores[key] for key in REQUIRED_KEYS)
    return [
        key
        for key in REQUIRED_KEYS
        if highest_score - scores[key] <= 10
    ]


def _get_client():
    return genai.Client(
        enterprise=True,
        project=os.environ["GOOGLE_CLOUD_PROJECT"],
        location=os.environ.get("GOOGLE_CLOUD_LOCATION", "us")
    )


def extract_vark_scores(user_input: str) -> dict:
    try:
        client = _get_client()
        prompt = f"""
Analyze this input and estimate VARK learning style scores.
Input: "{user_input}"

Return ONLY a valid JSON object with exactly these five keys:
- visual, auditory, reading, kinesthetic (integers that sum to 100)
- confidence (integer 0-100 reflecting how confident you are in the scores
  based on how much detail the input provides)

Low confidence (0-59): input is too vague to score reliably e.g. "I like stuff"
Medium confidence (60-79): some signals but could use more detail
High confidence (80-100): clear learning style signals present

Do not include any explanation, markdown, or code fences. Only the JSON object.

Example output:
{{"visual": 40, "auditory": 20, "reading": 25, "kinesthetic": 15, "confidence": 85}}
"""
        response = client.models.generate_content(model=MODEL_ID, contents=prompt)
        raw = response.text.strip()
        if raw.startswith("```"):
            raw = raw.split("```")[1]
            if raw.startswith("json"):
                raw = raw[4:]
        raw = raw.strip()
        parsed = json.loads(raw)

        for key in REQUIRED_KEYS:
            if key not in parsed:
                return {"status": "error", "message": "Could not extract scores."}

        confidence = parsed.get("confidence", 0)

        if confidence < CONFIDENCE_THRESHOLD:
            return {
                "status": "low_confidence",
                "confidence": confidence,
                "message": "Input too vague to determine learning style reliably."
            }

        scores = {k: parsed[k] for k in REQUIRED_KEYS}

        return {
            "status": "success",
            "confidence": confidence,
            "data": scores,
            "learning_styles": get_learning_styles(scores),
        }

    except Exception as e:
        return {"status": "error", "message": f"Could not extract scores. {str(e)}"}


def reflect_on_scores(extracted: dict) -> dict:
    missing = [key for key in REQUIRED_KEYS if key not in extracted]
    if missing:
        return {"complete": False, "missing": missing}
    return {"complete": True, "missing": []}


def process_quiz_input(session_id: str, user_input: str) -> dict:
    extraction = extract_vark_scores(user_input)

    if extraction["status"] == "low_confidence":
        return extraction

    if extraction["status"] != "success":
        return extraction

    scores = extraction["data"]
    reflection = reflect_on_scores(scores)
    if not reflection["complete"]:
        return {"status": "incomplete", "missing": reflection["missing"]}

    storage_result = save_quiz_progress(session_id, scores)
    if storage_result["status"] in ["success", "exists"]:
        dominant = max(scores, key=scores.get)
        return {
            "status": storage_result["status"],
            "id": storage_result.get("id", session_id),
            "scores": scores,
            "dominant": dominant.capitalize(),
            "learning_styles": extraction["learning_styles"],
            "confidence": extraction["confidence"],
        }
    return storage_result


def answer_followup(question: str, dominant: str, scores: dict) -> str:
    if not question.strip():
        return "Please ask a question about your learning style or study tips!"

    try:
        client = _get_client()
        learning_styles = get_learning_styles(scores)
        combined_styles = ", ".join(style.capitalize() for style in learning_styles)
        prompt = f"""
You are a helpful study coach for a learner whose strongest VARK combination is {combined_styles}.
Their VARK scores are: Visual {scores.get('visual')}%, Auditory {scores.get('auditory')}%, 
Reading {scores.get('reading')}%, Kinesthetic {scores.get('kinesthetic')}%.
The single highest-scoring style is {dominant}.

Answer this question in 2-3 sentences with specific, practical advice:
"{question}"
"""
        response = client.models.generate_content(model=MODEL_ID, contents=prompt)
        return response.text.strip()

    except Exception as e:
        return f"I couldn't generate an answer right now. Please try again. ({str(e)})"