let lakersData = [];
let lakersGames = [];
let lakersSeason = [];
let activeData = [];
let nbaData = [];
let nbaGames = [];
let nbaSeason = [];
let nbaRankings = [];
let leagueMode = "season";
let leagueMetric = "ORtg";
let selectedTeam = "LAL";
let performanceMode = "recent";
let activeCheckpoint = 5;
let offensiveLine;
let defensiveLine;
let observer;

async function loadData() {
    nbaData = await d3.csv("data/nba_timeline.csv", d3.autoType);
    nbaGames = await d3.csv("data/nba_games.csv", d3.autoType);
    nbaSeason = await d3.csv("data/nba_season_timeline.csv", d3.autoType);
    nbaRankings = await d3.csv("data/nba_rankings.csv", d3.autoType);
    
    filterTeamData(selectedTeam);

    console.log(nbaData);
    console.log(nbaGames);
    console.log(nbaSeason);
    console.log(nbaRankings);
    updateRatings(activeData[0]);
    createChart();
    updateChart(5);
    createStory();
    setupScrolling();
    setupPerformanceControls();
    setupTeamControls();
    createLeagueChart();
    setupLeagueControls();
    setupLeagueToggle();
}

function updateRatings(data) {
    d3.select("#offensive-rating").text(data.ORtg.toFixed(2));

    d3.select("#defensive-rating").text(data.DRtg.toFixed(2));

    d3.select("#offensive-rank")
        .text(`Rank: ${data.ORtgRank} of ${data.TeamsRanked}`);

    d3.select("#defensive-rank")
        .text(`Rank: ${data.DRtgRank} of ${data.TeamsRanked}`);
}

function createChart() {
    d3.select("#chart").selectAll("*").remove();

    const width = 700;
    const height = 400;

    const margin = {
        top: 30,
        right: 30,
        bottom: 50,
        left: 60
    };

    const svg = d3.select("#chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%");

    const xScale = d3.scaleLinear()
        .domain([5, d3.max(activeData, d => d.GameNumber)])
        .range([margin.left, width - margin.right]);

    const yScale = d3.scaleLinear()
        .domain([95, 125])
        .range([height - margin.bottom, margin.top]);

    const xAxis = d3.axisBottom(xScale)
        .tickValues(activeData.map(d => d.GameNumber));

    const yAxis = d3.axisLeft(yScale)
        .ticks(6);

    svg.append("g")
        .attr("transform", `translate(0, ${height - margin.bottom})`)
        .call(xAxis);

    svg.append("g")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(yAxis);

    offensiveLine = d3.line()
        .x(d => xScale(d.GameNumber))
        .y(d => yScale(d.ORtg));

    defensiveLine = d3.line()
        .x(d => xScale(d.GameNumber))
        .y(d => yScale(d.DRtg));

    svg.append("path")
        .attr("id", "offensive-line")
        .datum(activeData)
        .attr("fill", "none")
        .attr("stroke", "purple")
        .attr("stroke-width", 2)
        .attr("d", offensiveLine);
    
    svg.append("path")
        .attr("id", "defensive-line")
        .datum(activeData)
        .attr("fill", "none")
        .attr("stroke", "gold")
        .attr("stroke-width", 2)
        .attr("d", defensiveLine);
    
    svg.selectAll(".offensive-point")
        .data(activeData)
        .join("circle")
        .attr("class", "offensive-point")
        .attr("cx", d => xScale(d.GameNumber))
        .attr("cy", d => yScale(d.ORtg))
        .attr("r", 5)
        .attr("fill", "purple");

    svg.selectAll(".defensive-point")
        .data(activeData)
        .join("circle")
        .attr("class", "defensive-point")
        .attr("cx", d => xScale(d.GameNumber))
        .attr("cy", d => yScale(d.DRtg))
        .attr("r", 5)
        .attr("fill", "gold");

    svg.append("text")
        .attr("x", width / 2)
        .attr("y", height - 10)
        .attr("text-anchor", "middle")
        .attr("font-size", 14)
        .text("Games Completed");

    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -height / 2)
        .attr("y", 15)
        .attr("text-anchor", "middle")
        .attr("font-size", 14)
        .text("Points per 100 Possessions");

    svg.append("line")
        .attr("x1", 80)
        .attr("x2", 110)
        .attr("y1", 15)
        .attr("y2", 15)
        .attr("stroke", "#552583")
        .attr("stroke-width", 3);

    svg.append("text")
        .attr("x", 120)
        .attr("y", 19)
        .attr("font-size", 12)
        .text("Offensive Rating");

    svg.append("line")
        .attr("x1", 280)
        .attr("x2", 310)
        .attr("y1", 15)
        .attr("y2", 15)
        .attr("stroke", "#FDB927")
        .attr("stroke-width", 3);

    svg.append("text")
        .attr("x", 320)
        .attr("y", 19)
        .attr("font-size", 12)
        .text("Defensive Rating");

    svg.selectAll(".offensive-point")
    .append("title")
    .text(d => `Games ${performanceMode === "season" ? 1 : d.GameNumber - 4}-${d.GameNumber}

Offensive Rating: ${d.ORtg.toFixed(2)}
Rank: ${d.ORtgRank} of ${d.TeamsRanked}`);

svg.selectAll(".defensive-point")
    .append("title")
    .text(d => `Games ${performanceMode === "season" ? 1 : d.GameNumber - 4}-${d.GameNumber}

Defensive Rating: ${d.DRtg.toFixed(2)}
Rank: ${d.DRtgRank} of ${d.TeamsRanked}`);

    svg.selectAll(".offensive-point")
    .on("mouseover", function(event, d) {
        updateRatings(d);

        d3.select(this)
            .attr("r", 8);
    })
    .on("mouseout", function(event, d) {
        d3.select(this)
            .attr("r", 5);
    });

    svg.selectAll(".defensive-point")
    .on("mouseover", function(event, d) {
        updateRatings(d);

        d3.select(this)
            .attr("r", 8);
    })
    .on("mouseout", function(event, d) {
        d3.select(this)
            .attr("r", 5);
    });
}

function updateChart(gameNumber) {
    const visibleData = activeData.filter(
        d => d.GameNumber <= gameNumber
    );

    d3.select("#offensive-line")
        .datum(visibleData)
        .attr("d", offensiveLine);

    d3.select("#defensive-line")
        .datum(visibleData)
        .attr("d", defensiveLine);

    d3.selectAll(".offensive-point")
        .style("display", d =>
            d.GameNumber <= gameNumber ? null : "none"
        );

    d3.selectAll(".defensive-point")
        .style("display", d =>
            d.GameNumber <= gameNumber ? null : "none"
        );
}

function setupScrolling() {
    const steps = document.querySelectorAll(".step");

    if (observer) {
        observer.disconnect();
    }

    observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {

                const gameNumber = Number(entry.target.dataset.game);

                activeCheckpoint = gameNumber;

                updatePerformance(gameNumber);

                steps.forEach(step => {step.classList.remove("active");});
                entry.target.classList.add("active");
            }
        });
    }, {
        rootMargin: "-40% 0px -40% 0px",
        threshold: 0
    });

    steps.forEach(step => {
        observer.observe(step);
    });
}

function createStory() {
    const story = d3.select("#story");

    story.selectAll(".step").remove();

    const checkpoints = [...new Set(lakersGames.map(game => game.Checkpoint))];

    const storyData = checkpoints.map(checkpoint => ({
        GameNumber: checkpoint
    }));

    const steps = story.selectAll(".step")
        .data(storyData)
        .join("section")
        .attr("class", "step")
        .attr("data-game", d => d.GameNumber);

    steps.append("h2")
        .text(d => `Games ${d.GameNumber - 4}-${d.GameNumber}`);

    steps.each(function(d) {
        const games = lakersGames.filter(
            game => game.Checkpoint === d.GameNumber
        );

        if (games.length < 5) {
            d3.select(this)
                .append("p")
                .attr("class", "incomplete-checkpoint")
                .text(`In Progress: This checkpoint has ${games.length} of 5 games.`);
        }

        const wins = games.filter(game => game.Result === "W").length;

        const losses = games.filter(game => game.Result === "L").length;

        d3.select(this)
            .append("p")
            .attr("class", "record")
            .text(`The ${selectedTeam} went ${wins}-${losses} in this stretch.`);

        const gameRows = d3.select(this)
            .selectAll(".game-row")
            .data(games)
            .join("div")
            .attr("class", game => `game-row ${game.Result === "W" ? "win" : "loss"}`);

        gameRows.append("p")
            .attr("class", game => `game-date ${game.Result === "W" ? "win" : "loss"}`)
            .text(game => d3.utcFormat("%b %d, %Y")(game.game_date));

        const matchup = gameRows.append("div")
            .attr("class", "matchup");

        matchup.append("img")
            .attr("class", "team-logo")
            .attr("src", getTeamLogo(selectedTeam));

        matchup.append("span")
            .text("vs");
        
        matchup.append("img")
            .attr("class", "team-logo")
            .attr("src", game => getTeamLogo(game.Opponent));

        gameRows.append("p")
            .attr("class", "game-score")
            .text(game =>
                `${game.Result} ${game.team_score}-${game.OpponentPTS}`
            );
    });
}

function getTeamLogo(team) {
    return `https://a.espncdn.com/i/teamlogos/nba/500/${team.toLowerCase()}.png`;
}

function updatePerformance(gameNumber) {
    const visibleData = activeData.filter(
        d => d.GameNumber <= gameNumber
    );

    const checkpoint = visibleData[visibleData.length - 1];

    if (checkpoint) {
        updateRatings(checkpoint);
        updateChart(checkpoint.GameNumber);
    }
}

function setupPerformanceControls() {
    d3.select("#five-game-button")
        .on("click", () => changePerformanceMode("recent"));

    d3.select("#season-button")
        .on("click", () => changePerformanceMode("season"));
}

function changePerformanceMode(mode) {
    performanceMode = mode;

    if (mode === "recent") {
        activeData = lakersData;
    } else {
        activeData = lakersSeason;
    }

    d3.select("#five-game-button")
        .classed("active", mode === "recent");

    d3.select("#season-button")
        .classed("active", mode === "season");

    createChart();
    updatePerformance(activeCheckpoint);
}

function filterTeamData(team) {
    selectedTeam = team;

    lakersData = nbaData.filter(
        d => d.Team === team
    );

    lakersGames = nbaGames.filter(
        d => d.Team === team
    );

    lakersSeason = nbaSeason.filter(
        d => d.Team === team
    );

    if (performanceMode === "recent") {
        activeData = lakersData;
    } else {
        activeData = lakersSeason;
    }
}

function setupTeamControls() {

    const teams = [...new Set(
        nbaGames.map(d => d.Team)
    )].sort();

    d3.select("#team-select")
        .selectAll("option")
        .data(teams)
        .join("option")
        .attr("value", d => d)
        .text(d => d);

    d3.select("#team-select")
        .property("value", selectedTeam);

    d3.select("#team-select")
        .on("change", function() {
            changeTeam(this.value);
        });
}

function changeTeam(team) {

    filterTeamData(team);

    activeCheckpoint = 5;

    d3.select("#team-name").text(team);

    createChart();

    updatePerformance(activeCheckpoint);

    createStory();

    setupScrolling();

    window.scrollTo(0, 0);

    console.log("Selected Team:", selectedTeam);
    console.log(activeData);
}

function createLeagueChart() {

    d3.select("#league-chart").selectAll("*").remove();

    const leagueData = nbaRankings.filter(
        d => d.Mode === leagueMode
    );

    d3.select("#league-date")
    .text(
        `Data through ${d3.utcFormat("%B %d, %Y")(leagueData[0].Date)}`
    );

    leagueData.sort((a, b) =>
        leagueMetric === "ORtg"
            ? b.ORtg - a.ORtg
            : a.DRtg - b.DRtg
    );

    const width = 1000;
    const height = 1100;

    const margin = {
        top: 30,
        right: 80,
        bottom: 50,
        left: 120
    };

    const svg = d3.select("#league-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%");

    const xScale = d3.scaleLinear()
        .domain([
            0,
            d3.max(leagueData, d => d[leagueMetric])
        ])
        .nice()
        .range([margin.left, width - margin.right]);

    const yScale = d3.scaleBand()
        .domain(leagueData.map(d => d.Team))
        .range([margin.top, height - margin.bottom])
        .padding(0.2);

    svg.selectAll(".league-bar")
        .data(leagueData)
        .join("rect")
        .attr("class", "league-bar")
        .attr("x", xScale(0))
        .attr("y", d => yScale(d.Team))
        .attr("width", d =>
            xScale(d[leagueMetric]) - xScale(0)
        )
        .attr("height", yScale.bandwidth())
        .attr("fill",
            leagueMetric === "ORtg" ? "#552583" : "#FDB927"
        );

    svg.append("g")
        .attr("transform",
            `translate(0, ${height - margin.bottom})`
        )
        .call(d3.axisBottom(xScale));

    svg.selectAll(".league-rank")
        .data(leagueData)
        .join("text")
        .attr("class", "league-rank")
        .attr("x", 10)
        .attr("y", d =>
            yScale(d.Team) + yScale.bandwidth() / 2
        )
        .attr("dominant-baseline", "middle")
        .attr("font-size", 14)
        .text(d => d[leagueMetric + "Rank"]);
    
    svg.selectAll(".league-logo")
        .data(leagueData)
        .join("image")
        .attr("class", "league-logo")
        .attr("href", d => getTeamLogo(d.Team))
        .attr("x", 35)
        .attr("y", d => yScale(d.Team))
        .attr("width", 30)
        .attr("height", yScale.bandwidth());
    
    svg.selectAll(".league-team")
        .data(leagueData)
        .join("text")
        .attr("class", "league-team")
        .attr("x", 75)
        .attr("y", d =>
            yScale(d.Team) + yScale.bandwidth() / 2
        )
        .attr("dominant-baseline", "middle")
        .attr("font-size", 14)
        .text(d => d.Team);

    svg.selectAll(".league-value")
        .data(leagueData)
        .join("text")
        .attr("class", "league-value")
        .attr("x", d => xScale(d[leagueMetric]) + 10)
        .attr("y", d =>
            yScale(d.Team) + yScale.bandwidth() / 2
        )
        .attr("dominant-baseline", "middle")
        .attr("font-size", 14)
        .text(d => d[leagueMetric].toFixed(2));

}

function setupLeagueControls() {

    d3.select("#league-mode")
        .on("change", function() {

            leagueMode = this.value;

            createLeagueChart();
        });

    d3.select("#league-metric")
        .on("change", function() {

            leagueMetric = this.value;

            createLeagueChart();
        });
}

function setupLeagueToggle() {

    d3.select("#league-toggle")
        .on("click", function() {

            const leagueSection = d3.select("#league-rankings");

            const isHidden = leagueSection.property("hidden");

            leagueSection.property("hidden", !isHidden);

            d3.select(this)
                .text(
                    isHidden
                        ? "Hide League Rankings"
                        : "View League Rankings"
                );
        });
}

loadData();