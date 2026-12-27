let lakersData = [];

async function loadData() {
    lakersData = await d3.csv("data/lakers_timeline.csv",
    d3.autoType);
    console.log(lakersData);
    updateRatings(lakersData[0]);
    createChart();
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

    const offensiveLine = d3.line()
        .x(d => xScale(d.GameNumber))
        .y(d => yScale(d.ORtg));

    const defensiveLine = d3.line()
        .x(d => xScale(d.GameNumber))
        .y(d => yScale(d.DRtg));

    svg.append("path")
        .datum(lakersData)
        .attr("fill", "none")
        .attr("stroke", "purple")
        .attr("stroke-width", 2)
        .attr("d", offensiveLine);
    
    svg.append("path")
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

loadData();