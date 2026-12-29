import createPlotlyComponent from 'react-plotly.js/factory';
import Plotly from 'plotly.js/dist/plotly-basic.min';

// Uses pre-built plotly-basic.min (scatter + bar, ~1.0MB) instead of full plotly.min (~4.5MB).
const Plot = createPlotlyComponent(Plotly);

export default Plot;
