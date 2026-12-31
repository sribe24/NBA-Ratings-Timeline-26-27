import pandas as pd
import numpy as np
import sportsdataverse as sdv
from pathlib import Path

# Project directory
projectPath = Path(__file__).resolve().parents[1]
dataPath = projectPath / "data"

# NBA season
season = 2027

# Retrieve NBA box scores
teamBoxDF = sdv.nba.load_nba_team_boxscore(
    seasons=season,
    return_as_pandas=True
)

print("Team Box Scores:", teamBoxDF.shape)
print("Total Teams:", teamBoxDF["team_id"].nunique())
print("Total Games:", teamBoxDF["game_id"].nunique())
print("Latest Game:", teamBoxDF["game_date"].max())

# Validate retrieved data
if teamBoxDF.empty:
    raise ValueError("No NBA data was retrieved.")

requiredColumns = [
    "game_id",
    "game_date",
    "team_abbreviation",
    "team_score",
    "field_goals_attempted",
    "free_throws_attempted",
    "offensive_rebounds",
    "total_turnovers"
]

if not all(col in teamBoxDF.columns for col in requiredColumns):
    raise ValueError("Required columns are missing.")

if teamBoxDF[requiredColumns].isna().any().any():
    raise ValueError("Missing values in required columns.")

if teamBoxDF["team_abbreviation"].nunique() != 30:
    raise ValueError("Incomplete NBA team data.")

gameCounts = teamBoxDF.groupby("game_id")[
    "team_abbreviation"
].agg(["size", "nunique"])

if not ((gameCounts["size"] == 2) &
        (gameCounts["nunique"] == 2)).all():
    raise ValueError("Incomplete or duplicated game data.")

print("Initial data validation successful.")

# Calculate estimated possessions
ftWeight = 0.44

teamBoxDF["Possessions"] = (
    teamBoxDF["field_goals_attempted"]
    + ftWeight * teamBoxDF["free_throws_attempted"]
    - teamBoxDF["offensive_rebounds"]
    + teamBoxDF["total_turnovers"]
)

if (teamBoxDF["Possessions"] <= 0).any():
    raise ValueError("Invalid possession values.")

# Calculate offensive rating
teamBoxDF["ORtg"] = (
    teamBoxDF["team_score"]
    / teamBoxDF["Possessions"]
) * 100

# Retrieve opponent statistics
opponentDF = teamBoxDF[[
    "game_id",
    "team_abbreviation",
    "team_score",
    "Possessions"
]].copy()

opponentDF = opponentDF.rename(columns={
    "team_abbreviation": "Opponent",
    "team_score": "OpponentPTS",
    "Possessions": "OpponentPOSS"
})

# Merge team and opponent statistics
teamDefenseDF = teamBoxDF.merge(
    opponentDF,
    on="game_id"
)

teamDefenseDF = teamDefenseDF[
    teamDefenseDF["team_abbreviation"]
    != teamDefenseDF["Opponent"]
].reset_index(drop=True)

# Calculate defensive rating
teamDefenseDF["DRtg"] = (
    teamDefenseDF["OpponentPTS"]
    / teamDefenseDF["OpponentPOSS"]
) * 100

nbaDF = teamDefenseDF.copy()

nbaDF["game_date"] = pd.to_datetime(
    nbaDF["game_date"]
)

nbaDF = nbaDF.sort_values(
    ["team_abbreviation", "game_date"]
).reset_index(drop=True)

# Assign game numbers
nbaDF["GameNumber"] = (
    nbaDF.groupby("team_abbreviation").cumcount() + 1
)

# Assign five-game checkpoints
nbaDF["Checkpoint"] = (
    (nbaDF["GameNumber"] - 1) // 5 + 1
) * 5

# Determine game results
nbaDF["Result"] = np.where(
    nbaDF["team_score"] > nbaDF["OpponentPTS"],
    "W",
    "L"
)

print("NBA dataset successfully prepared.")

print(nbaDF[[
    "team_abbreviation",
    "GameNumber",
    "Opponent",
    "ORtg",
    "DRtg",
    "Result"
]].head(10))

# Calculate league ratings and rankings
def calculateLeagueRankings(data):

    rankingsDF = data.groupby(
        "team_abbreviation"
    ).agg({
        "game_id": "count",
        "team_score": "sum",
        "Possessions": "sum",
        "OpponentPTS": "sum",
        "OpponentPOSS": "sum"
    }).reset_index()

    rankingsDF["ORtg"] = (
        rankingsDF["team_score"]
        / rankingsDF["Possessions"]
    ) * 100

    rankingsDF["DRtg"] = (
        rankingsDF["OpponentPTS"]
        / rankingsDF["OpponentPOSS"]
    ) * 100

    rankingsDF["ORtgRank"] = rankingsDF["ORtg"].rank(
        ascending=False,
        method="min"
    )

    rankingsDF["DRtgRank"] = rankingsDF["DRtg"].rank(
        ascending=True,
        method="min"
    )

    rankingsDF = rankingsDF.rename(columns={
        "team_abbreviation": "Team",
        "game_id": "GamesPlayed"
    })

    return rankingsDF

# Identify every fifth game
nbaCheckpointsDF = nbaDF[
    nbaDF["GameNumber"] % 5 == 0
].copy()

nbaTimeline = []

for index, checkpoint in nbaCheckpointsDF.iterrows():

    team = checkpoint["team_abbreviation"]
    checkpointDate = checkpoint["game_date"]

    # Include games through checkpoint date
    historicalDF = nbaDF[
        nbaDF["game_date"] <= checkpointDate
    ].copy()

    # Select each team's most recent five games
    recentDF = historicalDF.sort_values(
        "game_date"
    ).groupby("team_abbreviation").tail(5)

    # Require five completed games before ranking
    recentDF = recentDF.groupby(
        "team_abbreviation"
    ).filter(lambda group: len(group) == 5)

    # Calculate league rankings
    historicalLeagueDF = calculateLeagueRankings(
        recentDF
    )

    # Isolate selected team
    teamRow = historicalLeagueDF[
        historicalLeagueDF["Team"] == team
    ].iloc[0]

    # Store checkpoint results
    nbaTimeline.append({
        "Team": team,
        "GameNumber": checkpoint["GameNumber"],
        "Date": checkpointDate,
        "ORtg": teamRow["ORtg"],
        "DRtg": teamRow["DRtg"],
        "ORtgRank": teamRow["ORtgRank"],
        "DRtgRank": teamRow["DRtgRank"],
        "TeamsRanked": len(historicalLeagueDF)
    })

nbaTimelineDF = pd.DataFrame(nbaTimeline)

print("\nFive-game timeline successfully created.")
print("Total Teams:", nbaTimelineDF["Team"].nunique())
print("Total Checkpoints:", len(nbaTimelineDF))

print(nbaTimelineDF.head(10).round({
    "ORtg": 2,
    "DRtg": 2,
}))

# Identify each team's latest game
latestGames = nbaDF.groupby(
    "team_abbreviation"
)["GameNumber"].transform("max")

# Include every fifth game and latest game
nbaSeasonCheckpointsDF = nbaDF[
    (nbaDF["GameNumber"] % 5 == 0) |
    (nbaDF["GameNumber"] == latestGames)
].copy()

nbaSeasonTimeline = []

for index, checkpoint in nbaSeasonCheckpointsDF.iterrows():

    team = checkpoint["team_abbreviation"]
    checkpointDate = checkpoint["game_date"]

    historicalDF = nbaDF[
        nbaDF["game_date"] <= checkpointDate
    ].copy()

    # Calculate cumulative league rankings
    seasonLeagueDF = calculateLeagueRankings(
        historicalDF
    )

    teamRow = seasonLeagueDF[
        seasonLeagueDF["Team"] == team
    ].iloc[0]

    nbaSeasonTimeline.append({
        "Team": team,
        "GameNumber": checkpoint["GameNumber"],
        "Date": checkpointDate,
        "ORtg": teamRow["ORtg"],
        "DRtg": teamRow["DRtg"],
        "ORtgRank": teamRow["ORtgRank"],
        "DRtgRank": teamRow["DRtgRank"],
        "TeamsRanked": len(seasonLeagueDF)
    })

nbaSeasonTimelineDF = pd.DataFrame(nbaSeasonTimeline)

print("\nSeason-to-date timeline successfully created.")
print("Total Teams:", nbaSeasonTimelineDF["Team"].nunique())
print("Total Checkpoints:", len(nbaSeasonTimelineDF))

print(nbaSeasonTimelineDF.head(10).round({
    "ORtg": 2,
    "DRtg": 2
}))

# Identify latest available game date
latestDate = nbaDF["game_date"].max()

# Season-to-date data
leagueSeasonDF = nbaDF.copy()

# Most recent five games for each team
leagueRecentDF = nbaDF.sort_values(
    "game_date"
).groupby("team_abbreviation").tail(5)

# Calculate rankings
recentRankingsDF = calculateLeagueRankings(
    leagueRecentDF
)

seasonRankingsDF = calculateLeagueRankings(
    leagueSeasonDF
)

# Identify performance modes
recentRankingsDF["Mode"] = "recent"
seasonRankingsDF["Mode"] = "season"

# Combine rankings
nbaRankingsDF = pd.concat(
    [recentRankingsDF, seasonRankingsDF],
    ignore_index=True
)

nbaRankingsDF["Date"] = latestDate

print("\nLeague rankings successfully created.")
print("Total Rows:", len(nbaRankingsDF))
print("Total Teams:", nbaRankingsDF["Team"].nunique())
print(nbaRankingsDF["Mode"].value_counts())

# Prepare individual game results
nbaGamesDF = nbaDF[[
    "team_abbreviation",
    "GameNumber",
    "Checkpoint",
    "game_date",
    "Opponent",
    "team_score",
    "OpponentPTS",
    "Result"
]].copy()

nbaGamesDF = nbaGamesDF.rename(columns={
    "team_abbreviation": "Team"
})

nbaGamesDF["game_date"] = pd.to_datetime(
    nbaGamesDF["game_date"]
).dt.strftime("%Y-%m-%d")

print("\nNBA game results successfully prepared.")
print("Total Records:", len(nbaGamesDF))
print("Total Teams:", nbaGamesDF["Team"].nunique())

# Validate final datasets
datasets = {
    "nba_games.csv": nbaGamesDF,
    "nba_timeline.csv": nbaTimelineDF,
    "nba_season_timeline.csv": nbaSeasonTimelineDF,
    "nba_rankings.csv": nbaRankingsDF
}

for filename, dataset in datasets.items():

    if dataset.empty:
        raise ValueError(f"{filename} is empty.")

    if dataset.isna().any().any():
        raise ValueError(f"{filename} contains missing values.")

    if dataset["Team"].nunique() != 30:
        raise ValueError(f"{filename} is missing NBA teams.")

    print(f"{filename}: Validation successful.")

# Validate league rankings
if len(nbaRankingsDF) != 60:
    raise ValueError("Incorrect number of league rankings.")

if not (nbaRankingsDF.groupby("Mode")["Team"].nunique()
        .reindex(["recent", "season"]) == 30).all():
    raise ValueError("Incomplete league ranking modes.")

# Prevent older or incomplete data from replacing existing data
existingGamesPath = dataPath / "nba_games.csv"

if existingGamesPath.exists():

    existingGamesDF = pd.read_csv(existingGamesPath)

    if len(nbaGamesDF) < len(existingGamesDF):
        raise ValueError("New dataset contains fewer game records.")

    existingLatestDate = pd.to_datetime(
        existingGamesDF["game_date"]
    ).max()

    if latestDate < existingLatestDate:
        raise ValueError("Retrieved data is older than existing data.")

print("\nAll final validation checks passed.")

# Ensure data folder exists
dataPath.mkdir(parents=True, exist_ok=True)

# Export updated datasets
for filename, dataset in datasets.items():

    outputPath = dataPath / filename

    dataset.to_csv(outputPath, index=False)

    print(f"Successfully updated {filename}")

print("\nNBA data update complete.")
print("Latest Game Date:", latestDate)