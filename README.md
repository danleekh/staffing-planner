# Staffing Plan Visualizer

## About

A Wails-based desktop application for visualizing engineering staffing plans across initiatives and engineers.

## Features

### Two Complementary Views

**Engineers View**: Shows each engineer as a row with their initiative assignments over time
- See who is working on what and when
- Identify gaps in engineer schedules
- View engineer capacity and skill sets

**Initiatives View**: Shows each initiative as a row with engineer allocations
- See how many engineers are assigned to each initiative
- Hover over bars to see which engineers are working on each initiative
- Track initiative timelines and deadlines

### View Models

The application uses distinct view models for each perspective:

**Engineer View Model (`SchedulePage`)**:
- `Rows`: Each row represents an engineer
- `Cells`: Spans of weeks showing initiative assignments
- `Initiatives`: Map of initiative details

**Initiative View Model (`InitiativesPage`)**:
- `Rows`: Each row represents an initiative
- `Cells`: Spans of weeks showing which engineers are allocated
- `Engineers`: Map of engineer details

You can configure the project by editing `wails.json`. More information about the project settings can be found
here: https://wails.io/docs/reference/project-config

## Live Development

To run in live development mode, run `wails dev` in the project directory. This will run a Vite development
server that will provide very fast hot reload of your frontend changes. If you want to develop in a browser
and have access to your Go methods, there is also a dev server that runs on http://localhost:34115. Connect
to this in your browser, and you can call your Go code from devtools.

## Building

To build a redistributable, production mode package, use `wails build`.
