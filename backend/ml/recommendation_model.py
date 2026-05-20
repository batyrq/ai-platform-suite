import pandas as pd
import numpy as np
from sklearn.decomposition import TruncatedSVD


class RecommendationModel:
    def __init__(self):
        self.is_trained = False
        self.user_item_matrix: np.ndarray | None = None
        self.user_factors: np.ndarray | None = None
        self.item_factors: np.ndarray | None = None
        self.user_ids: list[int] = []
        self.item_ids: list[int] = []
        self.stats: dict = {}

    def train(self, df: pd.DataFrame) -> dict:
        self.user_ids = sorted(df["user_id"].unique().tolist())
        self.item_ids = sorted(df["item_id"].unique().tolist())

        user_idx = {u: i for i, u in enumerate(self.user_ids)}
        item_idx = {it: i for i, it in enumerate(self.item_ids)}

        matrix = np.zeros((len(self.user_ids), len(self.item_ids)))
        for _, row in df.iterrows():
            u = user_idx.get(row["user_id"])
            it = item_idx.get(row["item_id"])
            if u is not None and it is not None:
                matrix[u][it] = float(row["rating"])

        self.user_item_matrix = matrix

        n_components = min(50, len(self.item_ids) - 1, len(self.user_ids) - 1)
        n_components = max(n_components, 1)

        svd = TruncatedSVD(n_components=n_components, random_state=42)
        self.user_factors = svd.fit_transform(matrix)
        self.item_factors = svd.components_.T

        total_ratings = len(df)
        total_possible = len(self.user_ids) * len(self.item_ids)
        sparsity = 1 - (total_ratings / total_possible) if total_possible > 0 else 0

        self.stats = {
            "users": len(self.user_ids),
            "items": len(self.item_ids),
            "ratings": total_ratings,
            "sparsity": round(sparsity * 100, 2),
        }
        self.is_trained = True
        return self.stats

    def predict(self, user_id: int, top_n: int = 10) -> list:
        if user_id not in self.user_ids:
            return []

        user_idx = self.user_ids.index(user_id)
        user_vec = self.user_factors[user_idx]
        scores = self.item_factors @ user_vec

        rated_items = np.where(self.user_item_matrix[user_idx] > 0)[0]
        scores[rated_items] = -np.inf

        top_indices = np.argsort(scores)[::-1][:top_n]
        return [
            {"item_id": int(self.item_ids[i]), "predicted_rating": round(float(scores[i]), 4)}
            for i in top_indices
            if scores[i] > -np.inf
        ]

    def similar_items(self, item_id: int, top_n: int = 10) -> list:
        if item_id not in self.item_ids:
            return []

        item_idx = self.item_ids.index(item_id)
        item_vec = self.item_factors[item_idx]

        norms = np.linalg.norm(self.item_factors, axis=1)
        norms[norms == 0] = 1
        item_norm = np.linalg.norm(item_vec) or 1

        similarities = (self.item_factors @ item_vec) / (norms * item_norm)
        similarities[item_idx] = -1

        top_indices = np.argsort(similarities)[::-1][:top_n]
        return [
            {"item_id": int(self.item_ids[i]), "similarity": round(float(similarities[i]), 4)}
            for i in top_indices
        ]
