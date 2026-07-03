"""Derive the Power BI report theme from the personal-brand-design tokens.

Single source of truth = personal-brand-design/outputs/json/tokens.flat.json.
Per the brand spec, dashboards / executive reports use DARK surfaces (light is
for documents / the HTML data-story), so this emits a dark theme. The amber
accent stays OUT of the categorical dataColors rotation (emphasis-only, by rule);
it lands on tableAccent / hyperlink so it appears only where attention is directed.

Usage: python tools/build_powerbi_theme.py
"""
import json
import os

TOKENS = "D:/Dev/Projects/personal-brand-design/outputs/json/tokens.flat.json"
OUT = "powerbi/theme/theme.json"


def fam(stack):
    """'\\'Barlow\\', system-ui, sans-serif' -> 'Barlow' (Power BI wants a family name)."""
    return stack.split(",")[0].strip().strip("'\"")


def main():
    t = json.load(open(TOKENS, encoding="utf-8"))
    g = t.get                                  # token getter
    ui, display = fam(g("font-ui")), fam(g("font-display"))

    solid = lambda c: {"solid": {"color": c}}

    theme = {
        "name": "Erick Garcia — Personal Brand (Dark)",
        "$schema": "https://raw.githubusercontent.com/microsoft/powerbi-desktop-samples/main/Report%20Theme%20JSON%20Schema/reportThemeSchema-2.114.json",
        # categorical rotation — cool/neutral only; amber is reserved for emphasis
        "dataColors": [g("data-1"), g("data-2"), g("data-3"), g("data-4"), g("data-5"), g("data-6"), g("data-7")],
        # structural
        "foreground": g("canvas-200"),
        "foregroundNeutralSecondary": g("canvas-500"),
        "foregroundNeutralTertiary": g("ink-400"),
        "background": g("ink-900"),
        "backgroundLight": g("ink-800"),
        "backgroundNeutral": g("ink-700"),
        "tableAccent": g("accent"),
        "hyperlink": g("accent-on-dark"),
        "visitedHyperlink": g("accent"),
        # status (base semantics; readable on dark)
        "good": g("success"),
        "neutral": g("warning"),
        "bad": g("error"),
        # diverging min->center->max (negative red / neutral / positive green)
        "minimum": g("error"),
        "center": g("canvas-400"),
        "maximum": g("success"),
        "null": g("ink-600"),
        "textClasses": {
            "callout": {"fontFace": ui, "fontSize": 40, "color": g("canvas-200")},   # KPI values
            "title":   {"fontFace": ui, "fontSize": 14, "color": g("canvas-200")},    # visual titles
            "header":  {"fontFace": ui, "fontSize": 12, "color": g("canvas-200")},
            "label":   {"fontFace": ui, "fontSize": 11, "color": g("canvas-500")},
        },
        "visualStyles": {
            "*": {
                "*": {
                    "background": [{"show": True, "color": solid(g("ink-800")), "transparency": 0}],
                    "border": [{"show": True, "color": solid(g("ink-600")), "radius": 4}],
                    "dropShadow": [{"show": False}],
                    "visualHeader": [{"show": True, "foreground": solid(g("canvas-500")),
                                       "background": solid(g("ink-800")), "border": solid(g("ink-600"))}],
                    "title": [{"show": True, "fontColor": solid(g("canvas-200")),
                               "background": solid(g("ink-800")), "alignment": "left",
                               "fontFamily": ui, "fontSize": 14}],
                    "categoryAxis": [{"labelColor": solid(g("canvas-500")), "titleColor": solid(g("canvas-500")),
                                       "gridlineShow": True, "gridlineColor": solid(g("ink-600"))}],
                    "valueAxis": [{"labelColor": solid(g("canvas-500")), "titleColor": solid(g("canvas-500")),
                                    "gridlineShow": True, "gridlineColor": solid(g("ink-600"))}],
                    "legend": [{"labelColor": solid(g("canvas-400")), "titleColor": solid(g("canvas-500"))}],
                    "labels": [{"color": solid(g("canvas-200"))}],
                }
            },
            "page": {
                "*": {
                    "background": [{"color": solid(g("ink-900")), "transparency": 0}],
                    "outspace": [{"color": solid(g("ink-950")), "transparency": 0}],
                }
            },
        },
    }

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(theme, f, ensure_ascii=False, indent=2)
    print(f"wrote {OUT}")
    print(f"  dataColors: {theme['dataColors']}")
    print(f"  fonts: ui={ui!r} display={display!r} (display used in manual title text boxes)")
    print(f"  surfaces: page={g('ink-900')} card={g('ink-800')} accent={g('accent')}")


if __name__ == "__main__":
    main()
