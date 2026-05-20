import pandas as pd
import numpy as np
from scipy import stats


def run_ab_test(df: pd.DataFrame, metric_type: str = "continuous", significance_level: float = 0.05) -> dict:
    group_a = df[df["group"].astype(str).str.upper() == "A"]["metric"].dropna().astype(float)
    group_b = df[df["group"].astype(str).str.upper() == "B"]["metric"].dropna().astype(float)

    if len(group_a) == 0 or len(group_b) == 0:
        return {"error": "Groups A and B must both have data"}

    mean_a = float(group_a.mean())
    mean_b = float(group_b.mean())
    std_a = float(group_a.std())
    std_b = float(group_b.std())

    mann_whitney_p: float | None = None

    if metric_type == "proportion":
        n_a, n_b = len(group_a), len(group_b)
        p_pool = (group_a.sum() + group_b.sum()) / (n_a + n_b)
        se = np.sqrt(p_pool * (1 - p_pool) * (1 / n_a + 1 / n_b))
        z_stat = (mean_a - mean_b) / se if se > 0 else 0.0
        p_value = float(2 * (1 - stats.norm.cdf(abs(z_stat))))
        test_statistic = float(z_stat)
        test_name = "Z-test (proportions)"
        phi_a = 2 * np.arcsin(np.sqrt(np.clip(mean_a, 0, 1)))
        phi_b = 2 * np.arcsin(np.sqrt(np.clip(mean_b, 0, 1)))
        effect_size = float(abs(phi_a - phi_b))
    else:
        t_stat, p_value_t = stats.ttest_ind(group_a, group_b, equal_var=False)
        test_statistic = float(t_stat)
        p_value = float(p_value_t)
        test_name = "Welch's t-test"
        u_stat, p_value_mw = stats.mannwhitneyu(group_a, group_b, alternative="two-sided")
        mann_whitney_p = round(float(p_value_mw), 6)
        pooled_std = np.sqrt((std_a**2 + std_b**2) / 2)
        effect_size = float((mean_b - mean_a) / pooled_std) if pooled_std > 0 else 0.0

    se_diff = np.sqrt(std_a**2 / len(group_a) + std_b**2 / len(group_b))
    z_crit = stats.norm.ppf(1 - significance_level / 2)
    diff = mean_b - mean_a
    ci_lower = float(diff - z_crit * se_diff)
    ci_upper = float(diff + z_crit * se_diff)

    is_significant = p_value < significance_level
    relative_change = float((mean_b - mean_a) / mean_a * 100) if mean_a != 0 else 0.0

    if is_significant:
        winner = "B" if mean_b > mean_a else "A"
        recommendation = (
            f"Group {winner} wins. Statistically significant difference (p={p_value:.4f}). "
            f"Relative change: {relative_change:+.1f}%."
        )
    else:
        recommendation = (
            f"No significant difference detected (p={p_value:.4f}). "
            "Cannot conclude which group performs better."
        )

    result: dict = {
        "is_significant": is_significant,
        "p_value": round(p_value, 6),
        "significance_level": significance_level,
        "test_name": test_name,
        "test_statistic": round(test_statistic, 4),
        "mean_a": round(mean_a, 4),
        "mean_b": round(mean_b, 4),
        "std_a": round(std_a, 4),
        "std_b": round(std_b, 4),
        "n_a": len(group_a),
        "n_b": len(group_b),
        "effect_size": round(effect_size, 4),
        "confidence_interval": {"lower": round(ci_lower, 4), "upper": round(ci_upper, 4)},
        "relative_change": round(relative_change, 2),
        "recommendation": recommendation,
        "distribution_data": {
            "a": group_a.tolist()[:500],
            "b": group_b.tolist()[:500],
        },
    }

    if mann_whitney_p is not None:
        result["mann_whitney_p"] = mann_whitney_p

    return result
