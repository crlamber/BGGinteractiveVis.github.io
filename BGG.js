//constants first
const rates = ["rating_1","rating_2","rating_3","rating_4","rating_5","rating_6","rating_7","rating_8","rating_9","rating_10"];
const fmt = d3.format(",");

// Scatter plot dimensions
const sw = 600, sh = 500;
const sm = { top: 20, right: 30, bottom: 60, left: 70 };

// hist chart dimensions
const lw = 460, lh = 300;
const lm = { top: 10, right: 20, bottom: 30, left: 50 };

//information text dimensions and font size
const tw=600, th=100
const tm={ top: 10, right: 20, bottom: 30, left: 50 };
const tf= 12
const tfString=`${tf}px`

//variables that can change

//x- and y- axis controls that are changed by slider and dropdown
let measure = "numR";
let zoomY=0;
let xMax=140000;
let xMin=1;

let selected = null;// selected boardgame (null means none selected)


d3.csv("BGGds.csv", d => {//load the data

  // Extract rating values and convert strings into numbers.
  const ratings = rates.map(r => +d[r]);

  // Return a boardgame object
  return {
    name: d.boardgame,
    link : d.url,
    year: +d.release_year,
    min_p: +d.min_players,
    max_p: +d.max_players,
    min_pt: +d.min_playtime,
    max_pt: +d.max_playtime,
    min_age: +d.minimum_age,
    avgR: +d.avg_rating,
    numR: +d.num_ratings,
    complexity: +d.complexity,
    rank: +d.rank_overall,
    price: +d.amazon_price,
    ratings: ratings,
    rank_S: +d.rank_strategy,
    rank_Th: +d.rank_thematic,
    rank_F: +d.rank_family,
    rank_W: +d.rank_war,
    rank_C: +d.rank_customizable,
    rank_A: +d.rank_abstract,
    rank_P: +d.rank_party,
    rank_Ch: +d.rank_childrens,
    description: d.description
  };

}).then(data => {

  console.table(data);

  // Pass the data to the function that creates the charts.
  draw(data);

});


function draw(data) {

  // Scatter plot
  // SVG drawing area for the main scatter plot
  const scatterSvg = d3.select("#scatter")
    .append("svg")
    .attr("width", sw)
    .attr("height", sh);

  // x and y scales

  // x scale
  const x = d3.scaleLinear()
    .range([sm.left, sw - sm.right]);
  // y scale
  const y = d3.scaleLinear()
    .domain([zoomY, 10])
    .range([sh - sm.bottom, sm.top]);

  //create axes

  // empty group for x-axis at the bottom of the scatter plot
  const xAxis = scatterSvg.append("g")
    .attr("transform", `translate(0,${sh - sm.bottom})`);


  // empty group for y-axis on the left
  const yAxis = scatterSvg.append("g")
    .attr("transform", `translate(${sm.left},0)`);
  
  //create the Legend
const legend = scatterSvg.append("g")
  .attr("transform", `translate(${sw - 160}, ${sm.top + 10})`);

legend.append("circle")//circle for legend
  .attr("cx", - 30)
  .attr("cy", -15)
  .attr("r", 5)
  .attr("fill", "#004D40");

legend.append("text")//text for legend
  .attr("x", -25)
  .attr("y", -11)
  .style("font-size", "12px")
  .text("=BGG Top Ten Overall Boardgames");

  //axis labels

  // X-axis label.
  const xLabel = scatterSvg.append("text")
    .attr("x", (sm.left + sw - sm.right) / 2)
    .attr("y", sh - 10)
    .attr("text-anchor", "middle")
    .attr("font-size", 12);


  // Y-axis label.
  scatterSvg.append("text")
    .attr("transform", "rotate(-90)") //rotate text
    .attr("x", -(sh / 2))
    .attr("y", 18)
    .attr("text-anchor", "middle")
    .attr("font-size", 12)
    .text("Average Rating");




  //Histogram

  const histSvg = d3.select("#hist")// Histogram SVG
    .append("svg")
    .attr("width", lw)
    .attr("height", lh);

  //x-axis label
  histSvg.append("text")
  .attr("x", (lw + lm.left - lm.right) / 2)
  .attr("y", lh -5)
  .attr("text-anchor", "middle")
  .text("Rating Category")
  .style("font-size", "10");

  //y-axis label
  histSvg.append("text")
  .attr("transform", "rotate(-90)")
  .attr("x", -lh / 2)
  .attr("y", 7)
  .attr("text-anchor", "middle")
  .text("Number of Ratings")
  .style("font-size", "10");

  // X-axis scale: position ratings evenly
  const lx = d3.scaleBand()
    .domain(rates)
    .range([lm.left, lw - lm.right])
    .padding(0.1); //space between bars


  // Y-axis scale: converts monthly trips into pixel positions.
  const ly = d3.scaleLinear()
    .domain([0, d3.max(data, d => d3.max(d.ratings))]).nice()
    .range([lh - lm.bottom, lm.top]);


  // Draw the X-axis.
  const xLabels = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
  histSvg.append("g")
    .attr("transform", `translate(0,${lh - lm.bottom})`)
    .call(d3.axisBottom(lx)
      .tickFormat((d, i) => xLabels[i]));


  // Draw the Y-axis.
  const histYAxis = histSvg.append("g")
    .attr("transform", `translate(${lm.left},0)`)
    .call(d3.axisLeft(ly).ticks(5));


  // Select the existing tooltip HTML element.
  const tooltip = d3.select("#tooltip");

const textSVG = d3.select("#body") //SVG for information on the selected boardgame
  .append("svg")
  .attr("width", tw)
  .attr("height", th);


  //render to update charts when needed
  function render() {
    const Fdata = data.filter(d =>!measure.startsWith("rank_") || d[measure] >0);//filter for boardgame filter dropdown
    //update X and Y scale
    x.domain([xMin, xMax])//xMax changes based on slider. may add functionaliaty for xMin at later date
    y.domain([zoomY, 10]);//zoomY changes based on dropdown

    //750 ms transtion animation
    const t = scatterSvg.transition().duration(750);
    // Update the X-axis with the new scale.
    xAxis.transition(t)
      .call(d3.axisBottom(x).ticks(5));
    // Update the Y-axis.
    yAxis.transition(t)
      .call(d3.axisLeft(y).ticks(5));


    // Update the X-axis label depending on the dropdown.
    const labels = {
    numR: "number of ratings of all boardgames",
    rank_S: "number of ratings of strategy boardgames",
    rank_Th: "number of ratings of thematic boardgames",
    rank_F: "number of ratings of family boardgames",
    rank_W: "number of ratings of war boardgames",
    rank_C: "number of ratings of customizable boardgames",
    rank_A: "number of ratings of abstract boardgames",
    rank_P: "number of ratings of party boardgames",
    rank_Ch: "number of ratings of children boardgames"
  };
  xLabel.text(labels[measure]);


    // Scatter plot dots
    // Each dot represents one boardgame
    scatterSvg.selectAll(".dot")
      .data(Fdata.filter(d => d.avgR >= zoomY), d => d.boardgame)//connect circle to boardgames, filters out dots based on drop-downs
      .join("circle") //creates, updates, and removes dots

        // Give every circle the CSS class "dot".
        .attr("class", "dot")

        //set x of dot to number of ratings
        .attr("cx", d => x(d.numR))

        //set y of dot to average rating
        .attr("cy", d => y(d.avgR))

        //set radius of circles
        .attr("r", 3)

        // Color the top ten BGG boardgames
        .attr("fill", d => d.rank <= 10 ? "#004D40" : "#1E88E5")


        // Add a border around each circle.
        .attr("stroke", "#fff")
        .attr("stroke-width", 1.5)

        // Make the selected station stand out.
        .classed("selected", d => d === selected)
        //show tooltip when hovering over dot
        .on("mouseenter", (event, d) => {

          // Enlarge the circle when the mouse moves over it.
          d3.select(event.currentTarget)
            .attr("r", 5);

          // Show information about the station.
          tooltip.style("opacity", 1).html(
            `<strong>${d.name}</strong> (${d.year})<br>
             ${fmt(d.avgR)} average rating · ${d.numR} ratings<br>
             ${fmt(d.rank)} rank overall`
          );

        })
        //move tooltip with mouse
        .on("mousemove", event => {

          tooltip.style("left", event.pageX + 12 + "px")
            .style("top", event.pageY - 28 + "px");

        })
        //restore circle size when mouse stops hovering
        .on("mouseleave", (event, d) => {

          // Return the circle to its original size.
          d3.select(event.currentTarget)
            .attr("r", 3);

          // Hide the tooltip.
          tooltip.style("opacity", 0);

        })

        // Selecting boardgame on click
        .on("click", (event, d) => {

          // If the boardgame is already selected, deselect it. Otherwise, select the newly clicked boardgame.
          selected = (selected === d) ? null : d;

          // update scatterplot and histogram
          render();

        });
    // update dot appearance of selected boardgame. give it dark outline and make larger
    scatterSvg.selectAll(".dot")
      .classed("selected", d => d === selected)
      .attr("r", d => d === selected ? 5 : 3)
      .attr("stroke", d => d === selected ? "#222" : "#fff")
      .attr("stroke-width", d => d === selected ? 2 : 1.5);


    //Update histogram

    // Change the title depending on whether a boardgame is selected
    d3.select("#hist-title").text(
      selected
        ? `${selected.name}: distribution of ratings`
        : "Click a boardgame for more information!"
    );

    ly.domain([0, selected ? d3.max(selected.ratings) : d3.max(data, d => d3.max(d.ratings))]).nice();
    //animation
  histYAxis.transition().duration(500).call(d3.axisLeft(ly).ticks(5));    
      histSvg.selectAll(".bar")
    //remake bars for histogram based on ratings data
  .data(selected ? selected.ratings.map((v, i) => ({
    rating: rates[i],
    count: v
  })) : [])
  .join("rect")
  .attr("class", "bar")
  .attr("x", d => lx(d.rating))
  .attr("width", lx.bandwidth())
  .attr("y", d => ly(d.count))
  .attr("height", d => lh - lm.bottom - ly(d.count))
  .attr("fill", "#FFC107");


 textSVG.selectAll("*").remove()//clear the textSVG before adding new text
 //information about selected boardgame appended to textSVG
 textSVG.append("text")
  .attr("x", tm.right)
  .attr("y", tm.top+tf)           
  .style("font-size", tfString)    
  .text(`Description: ${selected.description}`)

  pricetext=`Price on Amazon: $${selected.price}`
  if (selected.price==0){
    (pricetext=`Price: None given`);
  }    

 textSVG.append("text")//amazon price
  .attr("x", tm.right)
  .attr("y", tm.top+2*tf)           
  .style("font-size", tfString)
  .text(`${pricetext}`)
 textSVG.append("text")//player count
  .attr("x", tm.right)
  .attr("y", tm.top+3*tf)           
  .style("font-size", tfString) 
  .text(`Allowed Number of Players: ${selected.min_p}-${selected.max_p}`)

  ptText=`${selected.min_pt}-${selected.max_pt} minutes` //check if there is a range or single playtime provided
  if (selected.min_pt==selected.max_pt){
    ptText=`${selected.min_pt} minutes`
  }

 textSVG.append("text")//estimated playtime
  .attr("x", tm.right)
  .attr("y", tm.top+4*tf)           
  .style("font-size", tfString)   
  .text(`Estimated Playtime: ${ptText}`)

 textSVG.append("text")//estimated complexity rating
  .attr("x", tm.right)
  .attr("y", tm.top+5*tf)           
  .style("font-size", tfString)   
  .text(`Complexity Rating: ${selected.complexity}/5`)


Srank=""//3 gorgillion if-statements to show rankings within subcategories
Thrank=""
Frank=""
Wrank=""
Crank=""
Arank=""
Prank=""
Chrank=""
hasSubcat=false
rankString="No Subcategories"
if (selected.rank_S!=0&&selected.rank_S!=null){
  Srank=` Strategy Rank: ${selected.rank_S}`
  hasSubcat=true
}
if (selected.rank_Th!=0&&selected.rank_Th!=null){
  Thrank=` Thematic Rank: ${selected.rank_Th}`
  hasSubcat=true
}
if (selected.rank_F!=0&&selected.rank_F!=null){
  Frank=` Family Rank: ${selected.rank_F}`
  hasSubcat=true
}
if (selected.rank_W!=0&&selected.rank_W!=null){
  Wrank=` War Rank: ${selected.rank_W}`
  hasSubcat=true
}
if (selected.rank_C!=0&&selected.rank_C!=null){
  Crank=` Customizable Rank: ${selected.rank_C}`
  hasSubcat=true
}
if (selected.rank_A!=0&&selected.rank_A!=null){
  Arank=` Abstract Rank: ${selected.rank_A}`
  hasSubcat=true
}
if (selected.rank_P!=0&&selected.rank_P!=null){
  Prank=` Party Rank: ${selected.rank_P}`
  hasSubcat=true
}
if (selected.rank_Ch!=0&&selected.rank_Ch!=null){
  Chrank=` Childrens Rank: ${selected.rank_Ch}`
  hasSubcat=true
}
if (hasSubcat){
  rankString="Rankings Among Subcateggories-"
}
 textSVG.append("text")//subcategory ranking
  .attr("x", tm.right)
  .attr("y", tm.top+6*tf)           
  .style("font-size", tfString)   
  .text(`${rankString}${Srank}${Thrank}${Frank}${Wrank}${Crank}${Arank}${Prank}${Chrank}.`)

 textSVG.append("text")//BGG link
  .attr("x", tm.right)
  .attr("y", tm.top+7*tf)           
  .style("font-size", tfString)   
  .text(`Link to BGG: ${selected.link}`)
  }
  


  //dropdown stuff

  // Listen for changes to the measurement dropdown.
  d3.select("#measure").on("change", event => {

    // Read the newly selected dropdown value.
    measure = event.target.value;

    // Update the scatter plot.
    render();

  });
    // Listen for changes to the zoomY dropdown.
  d3.select("#zoomY").on("change", event => {

    // Read the newly selected dropdown value.
    zoomY = event.target.value;

    // Update the scatter plot.
    render();

  });
  //listen for changes on the x-slider

  d3.select("#xMaximum").on("change", event => {

    // Read the newly selected slider value.
    xMax = event.target.value;

    // Update the scatter plot.
    render();

  });
  
    d3.select("#xMinimum").on("change", event => {

    // Read the newly selected slider value.
    xMin = event.target.value;

    // Update the scatter plot.
    render();

  });
  

  // Draw the scatter plot for the first time.
  render();
}
