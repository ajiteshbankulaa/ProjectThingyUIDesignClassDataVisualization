# SALT Volunteer Analytics Dashboard

This project contains an interactive data visualization dashboard for exploring SALT volunteer data using D3.js. The dashboard combines two different visualization approaches in a single, professional interface with tabbed navigation.

## Features

### 🎯 **Interactive Tabbed Interface**
- **Industry Heatmap**: Shows volunteer concentration across industries and engagement metrics
- **Volunteer Scatterplot**: Displays individual volunteers with customizable axes and bubble sizing
- Smooth tab switching with professional styling

### 🎨 **Professional Design**
- Modern dark theme with gradient accents
- Responsive layout that works on desktop and mobile
- Enhanced tooltips with detailed information
- Loading states and smooth animations

### 📊 **Advanced Filtering & Controls**
- Multiple filter options (priority, region, country, education, etc.)
- Dynamic axis selection for scatterplot
- Bin count adjustment for heatmap
- Income range filtering
- Reset functionality

### 💡 **Rich Tooltips & Insights**
- Hover over heatmap cells for aggregated statistics
- Click/hover on scatterplot bubbles for individual volunteer details
- Summary boxes with key insights

## Files Structure

```
salt_d3/
├── index.html              # Main dashboard with tabbed interface
├── combined-visualizations.js  # Combined JavaScript for both charts
├── styles.css              # Enhanced professional styling
├── run.py                  # Data generation script
├── README.md               # This file
├── heatmap.html            # Legacy individual heatmap page
├── heatmap.js              # Legacy heatmap logic
├── scatter.html            # Legacy individual scatterplot page
├── scatter.js              # Legacy scatterplot logic
└── salt_volunteers_hurricane_global_*.csv  # Generated datasets
```

## How to Use

### Quick Start
1. **Start the Server**:
   ```bash
   python server.py
   ```
   This will automatically open your browser to the dashboard.

2. **Manual Access**: Open `index.html` in your web browser (with a local server for best results)

3. **Upload Data**: Use the file input to upload a CSV dataset (sample files are already generated)

4. **Explore**: Switch between tabs to explore different visualizations

5. **Filter**: Use the control panels to filter and customize views

### Alternative: Direct File Access
If you prefer not to run a server, you can open `index.html` directly in your browser, but you may need to disable CORS restrictions for local file access.

### Data Requirements
Your CSV should include these columns:
```csv
Volunteer_ID,Year,Age,Income,Hrs_Week_Job,Hrs_Week_SALT,Distance_NY,Family_In_NY,Time_Lived_NY_days,Children,Vacation_Time,Education,Marital_Status,Gender,Years_in_SALT,Industry,Altitude,Priority_of_Project,Volunteering_Frequency,Last_Time_Volunteered,State,Region,Country
```

### Generating Sample Data
Run the Python script to generate sample datasets:
```bash
python run.py
```
This creates CSV files with different numbers of volunteers for testing.

## Chart Descriptions

### 1. Volunteer Journey Timeline (Creative Flow Visualization)
**Purpose**: An innovative "river" visualization showing how volunteers progress through different engagement levels over time.

**What makes it creative**:
- **Flowing Rivers**: Each volunteer's journey is represented as a smooth, flowing line that changes thickness based on their commitment level
- **Animated Particles**: When playing the timeline, particles flow along volunteer paths showing their journey progression
- **Multi-dimensional**: Shows engagement levels, industry changes, and time progression simultaneously
- **Interactive Controls**: Play/pause animation, zoom controls, and journey type filtering

**Best for**:
- Understanding volunteer lifecycle and retention patterns
- Identifying engagement trends over time
- Visualizing how volunteers progress through different commitment levels
- Showing the impact of external events on volunteer participation

**Features**:
- Animated timeline playback with customizable speed
- Zoom controls for detailed exploration
- Industry-based color coding with gradient effects
- Hover tooltips showing complete volunteer journey statistics
- Multiple journey types (engagement, industry transitions, geographic movement)

### 2. Volunteer Reachability Scatterplot
**Purpose**: Explore individual volunteers and their characteristics through customizable relationships.

**Best for**:
- Finding volunteers who are both engaged and logistically practical
- Understanding trade-offs between different volunteer attributes
- Identifying specific individuals for targeted outreach

**Features**:
- Customizable X and Y axes
- Bubble sizing based on selected metrics
- Industry-based color coding
- Individual volunteer details on hover

## Most Effective Visualization

The **scatterplot** is generally the most effective for this dataset because:
- Shows individual volunteers directly
- Makes trade-offs between variables immediately visible
- Allows identification of specific volunteers for contact
- Provides detailed individual context

The **heatmap** is better for:
- Understanding aggregate patterns
- Quick overview of industry distributions
- Identifying general trends

## Technical Details

- **Framework**: Vanilla D3.js v7
- **Styling**: Custom CSS with CSS Variables
- **Responsiveness**: Mobile-friendly design
- **Browser Support**: Modern browsers with ES6+ support

## Browser Compatibility

Because browsers often block local file loading with `fetch()`, the dashboard uses file upload inputs. For development, you can:

1. Use a local server (recommended):
   ```bash
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000/index.html`

2. Or disable browser security for local files (not recommended for production)

## Development

The dashboard is built with:
- **HTML5** for structure
- **D3.js v7** for visualizations
- **CSS3** with custom properties for theming
- **ES6+ JavaScript** for interactivity

### Architecture
- Modular JavaScript with separate state management for each chart
- Shared utility functions for data processing
- Event-driven updates for responsive filtering
- Clean separation of concerns between visualization logic and UI controls
