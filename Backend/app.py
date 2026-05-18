import os

from flask import Flask, request, jsonify
from ultralytics import YOLO
from pymongo import MongoClient
from PIL import Image
import numpy as np
import base64
import io
from flask_cors import CORS
from waste_prices import prices
from twilio.rest import Client
from bson.objectid import ObjectId

app = Flask(__name__)
CORS(app)

# --------------------------------
# TWILIO CONFIGURATION
# --------------------------------

import os

account_sid = os.getenv("TWILIO_ACCOUNT_SID")
auth_token = os.getenv("TWILIO_AUTH_TOKEN")
twilio_number = os.getenv("TWILIO_PHONE_NUMBER")

twilio_client = Client(account_sid, auth_token)

# --------------------------------
# LOAD YOLO MODEL
# --------------------------------

model = YOLO("best.pt")

# --------------------------------
# MONGODB CONNECTION
# --------------------------------

client = MongoClient("mongodb://localhost:27017/")
db = client["agri_waste"]
collection = db["submissions"]

# --------------------------------
# FARMER IMAGE UPLOAD
# --------------------------------

@app.route("/detect", methods=["POST"])
def detect():

    try:

        file = request.files["image"]
        farmer = request.form.get("farmer")
        name = request.form.get("name")
        address = request.form.get("address")

        image = Image.open(file).convert("RGB")
        image_np = np.array(image)

        results = model(image_np)

        detected_items = []

        for box in results[0].boxes:

            cls_id = int(box.cls[0])
            label = model.names[cls_id]

            detected_items.append(label)

        unique_items = list(set(detected_items))

        waste_data = []

        for item in unique_items:

            price = prices.get(item, "Unknown")

            waste_data.append({
                "waste": item,
                "price_per_kg": price
            })

        # Annotated Image

        annotated = results[0].plot()

        img = Image.fromarray(annotated)

        buffer = io.BytesIO()

        img.save(buffer, format="JPEG", quality=95)

        encoded_image = base64.b64encode(buffer.getvalue()).decode()

        submission = {

            "name": name,
            "farmer": farmer,
            "address": address,
            "detected_waste": waste_data,
            "image": encoded_image,
            "status": "pending"

        }

        collection.insert_one(submission)

        return jsonify(waste_data)

    except Exception as e:

        return jsonify({"error": str(e)})


# --------------------------------
# GET ALL SUBMISSIONS
# --------------------------------

@app.route("/submissions", methods=["GET"])
def submissions():

    data = list(collection.find())

    for item in data:
        item["_id"] = str(item["_id"])

    return jsonify(data)


# --------------------------------
# APPROVE SUBMISSION
# --------------------------------

@app.route("/approve", methods=["POST"])
def approve():

    submission_id = request.json["id"]

    submission = collection.find_one({
        "_id": ObjectId(submission_id)
    })

    phone = submission.get("farmer")
    name = submission.get("name", "Farmer")

    collection.update_one(
        {"_id": ObjectId(submission_id)},
        {"$set": {"status": "approved"}}
    )

    try:

        twilio_client.messages.create(

            body=f"Hello {name}, your agricultural waste submission has been APPROVED by the admin. Thank you for using the platform.",

            from_=twilio_number,

            to=f"+91{phone}"

        )

    except Exception as e:

        print("SMS Error:", e)

    return jsonify({"message": "Approved"})


# --------------------------------
# REJECT SUBMISSION
# --------------------------------

@app.route("/reject", methods=["POST"])
def reject():

    submission_id = request.json["id"]

    collection.delete_one({
        "_id": ObjectId(submission_id)
    })

    return jsonify({"message": "Submission deleted"})


# --------------------------------
# RUN SERVER
# --------------------------------

if __name__ == "__main__":

    app.run(debug=True)