import createPlotlyComponent from 'react-plotly.js/factory';
import Plotly from 'plotly.js/dist/plotly-gl2d.min';

// Uses pre-built plotly-gl2d.min for WebGL 2D scattergl charts (e.g. FearAndGreedChart).
const PlotGl2d = createPlotlyComponent(Plotly);

export { Plotly };
export default PlotGl2d;
