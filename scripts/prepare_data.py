# This file cleans the excel file, it was ran once and created 
# the two clean files coverage.csv and regional.csv 

from pathlib import Path
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw" / "wuenic2025rev_web-update.xlsx"
OUT = ROOT / "data"

WHO_NAMES = {
    "afr": "Africa",
    "amr": "Americas",
    "emr": "Eastern Mediterranean",
    "eur": "Europe",
    "sear": "South-East Asia",
    "wpr": "Western Pacific",
}
INCOME_NAMES = {
    "low income": "Low income",
    "lower middle income": "Lower middle income",
    "upper middle income": "Upper middle income",
    "high income": "High income",
    "Not classified": "Not classified",
}

# 1. LOAD both sheets of the Excel file
country = pd.read_excel(RAW, sheet_name="country")
region = pd.read_excel(RAW, sheet_name="region")
rows_in = len(country)

# 2. SELECT the columns we need and rename them
country = country[[
    "iso3c", "country", "vaccine", "year", "coverage", "target_grp",
    "who", "world_bank", "african_union", "european_union",
]].rename(columns={
    "iso3c": "iso3", "who": "who_region", "world_bank": "income_group",
})

# 3. STANDARDISE text: dtp3 -> DTP3, afr -> Africa
country["vaccine"] = country["vaccine"].str.strip().str.upper()
country["country"] = country["country"].str.strip()
country["who_region"] = country["who_region"].map(WHO_NAMES)
country["income_group"] = country["income_group"].map(INCOME_NAMES)

# 4. LABEL missing groups instead of deleting the rows
country["who_region"] = country["who_region"].fillna("Not classified")
country["african_union"] = country["african_union"].fillna("Not a member")
country["european_union"] = (
    country["european_union"].map({"european_union": "Member"}).fillna("Not a member")
)

# 5. CALCULATE the change since the previous year (empty if that year is missing)
country = country.sort_values(["iso3", "vaccine", "year"])
groups = country.groupby(["iso3", "vaccine"])
is_next_year = groups["year"].diff() == 1
country["annual_coverage_change"] = (
    groups["coverage"].diff().where(is_next_year).astype("Int64")
)

# 6. AVERAGES: keep only global, WHO region and income group
region = region[region["region_type"].isin(["global", "who", "world Bank"])].copy()
region["region_type"] = region["region_type"].map(
    {"global": "global", "who": "who_region", "world Bank": "income_group"}
)
region["region"] = region["region"].replace(
    {"unicef_global": "World", **WHO_NAMES, **INCOME_NAMES}
)
region["vaccine"] = region["vaccine"].str.strip().str.upper()
region = region[["region_type", "region", "vaccine", "year", "coverage"]]
region = region.sort_values(["region_type", "region", "vaccine", "year"])

# 7. CHECK the result: stops with an error if something is wrong
assert len(country) == rows_in, "Rows were lost"
assert not country.duplicated(["iso3", "vaccine", "year"]).any(), "Duplicate rows"
assert country["coverage"].between(0, 100).all(), "Coverage outside 0-100"
assert country.drop(columns="annual_coverage_change").notna().all().all(), "Missing values"
assert region.notna().all().all(), "Missing values in averages"

# 8. SAVE the two clean files
country.to_csv(OUT / "coverage.csv", index=False, encoding="utf-8")
region.to_csv(OUT / "regional.csv", index=False, encoding="utf-8")

print(f"coverage.csv: {len(country):,} rows, {country['iso3'].nunique()} countries")
print(f"regional.csv: {len(region):,} rows")
print("All checks passed.")