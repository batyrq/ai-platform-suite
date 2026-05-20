import pandas as pd
import numpy as np
import xgboost as xgb
import shap
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
from typing import Any


class PredictionModel:
    def __init__(self):
        self.is_trained = False
        self.model = None
        self.feature_columns: list[str] = []
        self.target_column: str = ""
        self.explainer = None

    def train(self, df: pd.DataFrame, target_column: str) -> dict:
        self.target_column = target_column

        feature_cols = []
        for col in df.columns:
            if col == target_column:
                continue
            try:
                df[col] = pd.to_numeric(df[col])
                feature_cols.append(col)
            except (ValueError, TypeError):
                pass

        self.feature_columns = feature_cols
        if not self.feature_columns:
            return {"error": "No numeric feature columns found"}

        X = df[self.feature_columns].fillna(0)
        y = pd.to_numeric(df[target_column])

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        self.model = xgb.XGBRegressor(
            n_estimators=100, learning_rate=0.1, max_depth=5, random_state=42, verbosity=0
        )
        self.model.fit(X_train, y_train)

        preds = self.model.predict(X_test)
        rmse = float(np.sqrt(mean_squared_error(y_test, preds)))
        r2 = float(r2_score(y_test, preds))

        self.explainer = shap.TreeExplainer(self.model)

        importances = self.model.feature_importances_
        feature_importance = sorted(
            [{"feature": col, "importance": float(imp)} for col, imp in zip(self.feature_columns, importances)],
            key=lambda x: x["importance"],
            reverse=True,
        )

        sample = X_test.iloc[: min(100, len(X_test))]
        shap_values = self.explainer.shap_values(sample)
        shap_summary = {
            "features": self.feature_columns,
            "mean_abs_shap": [float(np.abs(shap_values[:, i]).mean()) for i in range(len(self.feature_columns))],
        }

        self.is_trained = True
        return {
            "rmse": round(rmse, 4),
            "r2": round(r2, 4),
            "feature_importance": feature_importance,
            "shap_summary_json": shap_summary,
            "feature_columns": self.feature_columns,
            "n_train": len(X_train),
            "n_test": len(X_test),
        }

    def predict(self, features: dict[str, Any]) -> dict:
        X = pd.DataFrame([{col: features.get(col, 0) for col in self.feature_columns}])
        prediction = float(self.model.predict(X)[0])

        shap_values = self.explainer.shap_values(X)[0]
        shap_explanation = sorted(
            [
                {"feature": col, "value": float(features.get(col, 0)), "impact": float(shap_values[i])}
                for i, col in enumerate(self.feature_columns)
            ],
            key=lambda x: abs(x["impact"]),
            reverse=True,
        )

        return {"prediction": round(prediction, 4), "shap_values": shap_explanation}
