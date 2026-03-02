from typing import Any, Dict


class ThreatDetector:
    """
    Lightweight rule-based threat detector.

    This avoids external ML libraries so the backend is easy to
    install on any system, but still returns an anomaly_score in
    the same format the frontend expects.
    """

    def score(self, features: Dict[str, Any]) -> Dict[str, Any]:
        amount = float(features.get("amount", 0.0))
        latency_ms = float(features.get("latency_ms", 50.0))
        risk_score = float(features.get("risk_score", 0.5))

        # Normalize simple heuristics into 0–1
        amount_component = min(amount / 1000.0, 1.0)
        latency_component = min(latency_ms / 500.0, 1.0)
        risk_component = max(0.0, min(risk_score, 1.0))

        anomaly_score = (
            0.5 * risk_component + 0.3 * amount_component + 0.2 * latency_component
        )

        is_threat = anomaly_score >= 0.6

        return {
            "anomaly_score": float(round(anomaly_score, 4)),
            "is_threat": bool(is_threat),
        }


detector = ThreatDetector()

