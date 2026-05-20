import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
import plotly.graph_objects as go
import json


def detect_anomalies(df: pd.DataFrame, contamination: float = 0.1) -> dict:
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    if not numeric_cols:
        return {"error": "No numeric columns found in CSV"}

    X = df[numeric_cols].fillna(df[numeric_cols].median())

    model = IsolationForest(contamination=contamination, random_state=42, n_estimators=100)
    predictions = model.fit_predict(X)
    scores = model.decision_function(X)

    anomaly_mask = predictions == -1
    anomalies = []
    for idx in np.where(anomaly_mask)[0]:
        anomalies.append(
            {
                "row_index": int(idx),
                "values": {col: float(X.iloc[idx][col]) for col in numeric_cols},
                "anomaly_score": float(scores[idx]),
            }
        )

    feature_importance = []
    for col in numeric_cols:
        corr = abs(float(X[col].corr(pd.Series(scores))))
        feature_importance.append({"feature": col, "importance": corr if not np.isnan(corr) else 0.0})
    feature_importance.sort(key=lambda x: x["importance"], reverse=True)

    x_col = numeric_cols[0]
    y_col = numeric_cols[1] if len(numeric_cols) > 1 else numeric_cols[0]
    normal_mask = predictions == 1

    fig = go.Figure()
    fig.add_trace(
        go.Scatter(
            x=X[x_col][normal_mask].tolist(),
            y=X[y_col][normal_mask].tolist(),
            mode="markers",
            name="Normal",
            marker=dict(color="steelblue", size=6, opacity=0.7),
        )
    )
    fig.add_trace(
        go.Scatter(
            x=X[x_col][anomaly_mask].tolist(),
            y=X[y_col][anomaly_mask].tolist(),
            mode="markers",
            name="Anomaly",
            marker=dict(color="red", size=10, symbol="x"),
        )
    )
    fig.update_layout(
        title="Anomaly Detection Results",
        xaxis_title=x_col,
        yaxis_title=y_col,
        template="plotly_dark",
        paper_bgcolor="#111827",
        plot_bgcolor="#111827",
        margin=dict(l=40, r=40, t=50, b=40),
    )

    return {
        "total_rows": len(df),
        "anomalies_found": int(anomaly_mask.sum()),
        "contamination_rate": float(anomaly_mask.mean()),
        "anomalies": anomalies,
        "feature_importance": feature_importance,
        "plotly_chart_json": json.loads(fig.to_json()),
    }
