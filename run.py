"""
SALT Volunteer Data Generator
Generates 1000 cross-sectional volunteer records (one row per volunteer).
Relationships are internally logical:
  - Healthcare/Finance workers earn more but work longer hours
  - NYC-area volunteers volunteer more frequently
  - Higher engagement correlates with longer tenure
  - More children = less free time for volunteering
"""

import pandas as pd
import random
import math
from datetime import date, timedelta

random.seed(42)  # Reproducible

NUM_VOLUNTEERS = 1000

# ─── Geographic Constants ───
ALL_STATES = [
    "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN",
    "IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV",
    "NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN",
    "TX","UT","VT","VA","WA","WV","WI","WY"
]
COUNTRIES = ["USA","India","Canada","UK","Australia","Germany","Mexico","Brazil","Japan","South Africa"]
COUNTRY_WEIGHTS = [85, 4, 3, 2, 1, 1, 1, 1, 1, 1]

REGIONS_BY_STATE = {
    "CT":"Northeast","DE":"Northeast","ME":"Northeast","MD":"Northeast",
    "MA":"Northeast","NH":"Northeast","NJ":"Northeast","NY":"Northeast",
    "PA":"Northeast","RI":"Northeast","VT":"Northeast",
    "IL":"Midwest","IN":"Midwest","IA":"Midwest","KS":"Midwest",
    "MI":"Midwest","MN":"Midwest","MO":"Midwest","NE":"Midwest",
    "ND":"Midwest","OH":"Midwest","SD":"Midwest","WI":"Midwest",
    "AL":"South","AR":"South","FL":"South","GA":"South","KY":"South",
    "LA":"South","MS":"South","NC":"South","SC":"South","TN":"South",
    "TX":"South","VA":"South","WV":"South",
    "AK":"West","AZ":"West","CA":"West","CO":"West","HI":"West",
    "ID":"West","MT":"West","NV":"West","NM":"West","OK":"West",
    "OR":"West","UT":"West","WA":"West","WY":"West",
}

INDUSTRIES = ["Technology","Healthcare","Finance","Education","Non-Profit","Retail","Construction"]
INDUSTRY_WEIGHTS = [18, 8, 12, 15, 18, 16, 13]

FREQ_OPTIONS = ["Weekly","Bi-Weekly","Monthly","Quarterly","Yearly"]
PRIORITY_OPTIONS = ["Low","Medium","High","Critical"]
EDUCATION_OPTIONS = ["High School","Some College","Bachelors","Masters","PhD"]


def generate_volunteer(vid):
    """Generate a single volunteer record with internally consistent relationships."""

    # ── Demographics ──
    age = random.randint(19, 72)

    if age < 22:
        edu = random.choice(["High School", "Some College"])
    elif age < 26:
        edu = random.choices(["Some College", "Bachelors"], weights=[30, 70])[0]
    elif age < 30:
        edu = random.choices(["Bachelors", "Masters"], weights=[60, 40])[0]
    else:
        edu = random.choices(["High School", "Some College", "Bachelors", "Masters", "PhD"],
                             weights=[12, 8, 40, 30, 10])[0]

    gender = random.choices(["Male", "Female", "Non-binary"], weights=[48, 48, 4])[0]

    if age < 25:
        marital = "Single"
        children = 0
    elif age < 32:
        marital = random.choices(["Single", "Married"], weights=[55, 45])[0]
        children = random.randint(0, 2) if marital == "Married" else 0
    else:
        marital = random.choices(["Single", "Married", "Divorced"], weights=[20, 65, 15])[0]
        children = random.randint(0, 4) if marital != "Single" else random.choice([0, 0, 1])

    # ── Industry & Work ──
    industry = random.choices(INDUSTRIES, weights=INDUSTRY_WEIGHTS)[0]

    if industry == "Healthcare" and edu in ("Masters", "PhD"):
        hrs_job = random.randint(50, 70)
        income = random.uniform(150000, 350000)
        vacation = random.randint(15, 25)
    elif industry in ("Technology", "Finance"):
        hrs_job = random.randint(40, 58)
        income = random.uniform(70000, 220000) * (1 + (age - 22) * 0.015)
        vacation = random.randint(12, 20)
    elif industry in ("Retail", "Construction"):
        hrs_job = random.randint(32, 48)
        income = random.uniform(28000, 80000)
        vacation = random.randint(5, 14)
    elif industry == "Healthcare":
        hrs_job = random.randint(38, 55)
        income = random.uniform(50000, 120000)
        vacation = random.randint(10, 20)
    else:  # Education, Non-Profit
        hrs_job = random.randint(30, 45) if age >= 23 else random.randint(15, 30)
        income = random.uniform(35000, 85000) if age >= 23 else random.uniform(12000, 30000)
        vacation = random.randint(10, 20) if age >= 23 else random.randint(0, 5)

    # ── Geography ──
    country = random.choices(COUNTRIES, weights=COUNTRY_WEIGHTS)[0]

    if country == "USA":
        # Weight NY heavily (SALT origin)
        state = random.choices(
            ["NY"] + [s for s in ALL_STATES if s != "NY"],
            weights=[35] + [1] * 49
        )[0]

        if state == "NY":
            # Bi-modal: NYC metro (close) or upstate (far)
            if random.random() < 0.6:
                distance_ny = round(random.uniform(1, 50), 1)
            else:
                distance_ny = round(random.uniform(120, 250), 1)
            region = "Northeast"
            time_ny_days = random.randint(int(age * 365 * 0.3), age * 365)
            family_ny = random.randint(1, 8)
        else:
            region = REGIONS_BY_STATE.get(state, "South")
            distance_ny = round(random.uniform(80, 3000), 1)
            time_ny_days = random.choices([0, random.randint(30, 800)], weights=[75, 25])[0]
            family_ny = random.choices([0, 1, 2], weights=[80, 15, 5])[0]
    else:
        state = "N/A"
        region = "International"
        distance_ny = round(random.uniform(3000, 10000), 1)
        time_ny_days = 0
        family_ny = 0

    altitude = round(random.uniform(10, 800) if region == "Northeast" else random.uniform(50, 6000), 1)

    # ── SALT Engagement ──
    # Tenure: weighted toward shorter (power-law-ish)
    max_tenure = min(age - 18, 16)
    if max_tenure <= 0:
        max_tenure = 1
    years_in_salt = random.choices(
        list(range(1, max_tenure + 1)),
        weights=[1 / (y ** 0.6) for y in range(1, max_tenure + 1)]
    )[0]

    # Free time budget → SALT hours
    free_hours = 168 - 56 - hrs_job - (children * 10)
    max_vol = max(1, int(free_hours * 0.18))

    # Nearby volunteers contribute more hours
    proximity_bonus = 1.3 if distance_ny < 100 else (1.1 if distance_ny < 500 else 1.0)
    hrs_salt = min(max(1, int(random.randint(1, max_vol) * proximity_bonus)), 25)

    # Frequency depends on distance
    if distance_ny > 2000:
        vol_freq = random.choices(["Yearly", "Quarterly"], weights=[70, 30])[0]
    elif distance_ny > 500:
        vol_freq = random.choices(["Quarterly", "Monthly"], weights=[50, 50])[0]
    elif distance_ny > 100:
        vol_freq = random.choices(["Monthly", "Bi-Weekly"], weights=[60, 40])[0]
    else:
        vol_freq = random.choices(["Weekly", "Bi-Weekly", "Monthly"], weights=[40, 40, 20])[0]

    # Priority: distance + randomness
    if distance_ny > 2000 or country != "USA":
        priority = random.choices(PRIORITY_OPTIONS, weights=[5, 15, 35, 45])[0]
    elif distance_ny > 150:
        priority = random.choices(PRIORITY_OPTIONS, weights=[10, 30, 40, 20])[0]
    else:
        priority = random.choices(PRIORITY_OPTIONS, weights=[20, 35, 30, 15])[0]

    # Last volunteered date (more recent for frequent volunteers)
    base_date = date(2026, 3, 1)
    if vol_freq == "Weekly":
        days_ago = random.randint(1, 14)
    elif vol_freq == "Bi-Weekly":
        days_ago = random.randint(1, 30)
    elif vol_freq == "Monthly":
        days_ago = random.randint(7, 60)
    elif vol_freq == "Quarterly":
        days_ago = random.randint(30, 120)
    else:
        days_ago = random.randint(90, 400)
    last_vol = base_date - timedelta(days=days_ago)

    return {
        "Volunteer_ID": vid,
        "Age": age,
        "Income": round(income, 2),
        "Hrs_Week_Job": hrs_job,
        "Hrs_Week_SALT": hrs_salt,
        "Distance_NY": distance_ny,
        "Family_In_NY": family_ny,
        "Time_Lived_NY_days": time_ny_days,
        "Children": children,
        "Vacation_Time": vacation,
        "Education": edu,
        "Marital_Status": marital,
        "Gender": gender,
        "Years_in_SALT": years_in_salt,
        "Industry": industry,
        "Altitude": altitude,
        "Priority_of_Project": priority,
        "Volunteering_Frequency": vol_freq,
        "Last_Time_Volunteered": last_vol.isoformat(),
        "State": state,
        "Region": region,
        "Country": country,
    }


if __name__ == "__main__":
    volunteers = [generate_volunteer(1001 + i) for i in range(NUM_VOLUNTEERS)]
    df = pd.DataFrame(volunteers)
    df.to_csv("salt_volunteers.csv", index=False)
    print(f"Generated {len(df)} volunteer records → salt_volunteers.csv")
    print(f"Industries: {df['Industry'].value_counts().to_dict()}")
    print(f"Priorities: {df['Priority_of_Project'].value_counts().to_dict()}")
    print(f"Regions:    {df['Region'].value_counts().to_dict()}")