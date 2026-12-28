let lakersData = [];
let lakersGames = [];
let lakersSeason = [];
let offensiveLine;
let defensiveLine;

async function loadData() {
    lakersData = await d3.csv("data/lakers_timeline.csv",
    d3.autoType);
    
    lakersGames = await d3.csv("data/lakers_games.csv", d3.autoType);

    lakersSeason = await d3.csv("data/lakers_season_timeline.csv", d3.autoType);
    
    console.log(lakersData);
    console.log(lakersGames);
    console.log(lakersSeason);
    updateRatings(lakersData[0]);
    createChart();
    updateChart(5);
    createStory();
    setupScrolling();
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
        .domain([5, d3.max(lakersData, d => d.GameNumber)])
        .range([margin.left, width - margin.right]);

    const yScale = d3.scaleLinear()
        .domain([95, 125])
        .range([height - margin.bottom, margin.top]);

    const xAxis = d3.axisBottom(xScale)
        .tickValues(lakersData.map(d => d.GameNumber));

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
        .datum(lakersData)
        .attr("fill", "none")
        .attr("stroke", "purple")
        .attr("stroke-width", 2)
        .attr("d", offensiveLine);
    
    svg.append("path")
        .attr("id", "defensive-line")
        .datum(lakersData)
        .attr("fill", "none")
        .attr("stroke", "gold")
        .attr("stroke-width", 2)
        .attr("d", defensiveLine);
    
    svg.selectAll(".offensive-point")
        .data(lakersData)
        .join("circle")
        .attr("class", "offensive-point")
        .attr("cx", d => xScale(d.GameNumber))
        .attr("cy", d => yScale(d.ORtg))
        .attr("r", 5)
        .attr("fill", "purple");

    svg.selectAll(".defensive-point")
        .data(lakersData)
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
    .text(d => `Games ${d.GameNumber - 4}-${d.GameNumber}

Offensive Rating: ${d.ORtg.toFixed(2)}
Rank: ${d.ORtgRank} of ${d.TeamsRanked}`);

svg.selectAll(".defensive-point")
    .append("title")
    .text(d => `Games ${d.GameNumber - 4}-${d.GameNumber}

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
    const visibleData = lakersData.filter(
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

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {

                const gameNumber = Number(entry.target.dataset.game);

                const checkpoint = lakersData.find(
                    d => d.GameNumber === gameNumber
                );

                if (checkpoint) {
                    updateRatings(checkpoint);
                    updateChart(gameNumber);
                } else {
                    const closestCheckpoint = lakersData[lakersData.length - 1];
                    updateRatings(closestCheckpoint);
                    updateChart(closestCheckpoint.GameNumber);
                }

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
            .text(`The Lakers went ${wins}-${losses} in this stretch.`);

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
            .attr("src", getTeamLogo("LAL"));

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

loadData();