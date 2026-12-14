"""
Task 1 (Optional Deliverable): Saved Model & Standalone House Price Predictor CLI
Uses the trained California Housing Linear Regression weights (or loads california_housing_lr.pkl if present).
"""
import json
import os

WEIGHTS = {
  "intercept": -38.71913,
  "coefficients": {
    "MedInc": 0.388362,
    "HouseAge": 0.009278,
    "AveRooms": -0.018828,
    "AveBedrms": 0.218754,
    "Population": -0.000004,
    "AveOccup": -0.003239,
    "Latitude": -0.450234,
    "Longitude": -0.459454
  }
}

def predict_house_value(features: dict) -> float:
    if os.path.exists("california_housing_lr.pkl"):
        import pickle
        import pandas as pd
        with open("california_housing_lr.pkl", "rb") as f:
            model = pickle.load(f)
        return float(model.predict(pd.DataFrame([features]))[0])
    pred = WEIGHTS["intercept"]
    for feat, coef in WEIGHTS["coefficients"].items():
        pred += coef * float(features[feat])
    return pred

if __name__ == "__main__":
    print("=== California Housing Price Predictor (Linear Regression) ===")
    defaults = {
        "MedInc": 3.87,
        "HouseAge": 28.6,
        "AveRooms": 5.43,
        "AveBedrms": 1.10,
        "Population": 1425.0,
        "AveOccup": 3.07,
        "Latitude": 35.63,
        "Longitude": -119.57,
    }
    user_input = {}
    for k, default_val in defaults.items():
        raw = input(f"{k} [default {default_val}]: ").strip()
        user_input[k] = float(raw) if raw else default_val
    val_100k = predict_house_value(user_input)
    print(f"\nPredicted Median House Value: ${val_100k * 100000:,.2f} ({val_100k:.4f} x $100k)")