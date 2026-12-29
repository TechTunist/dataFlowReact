import { useState, useEffect, createContext, memo, Suspense } from "react";
import { lazyWithRetry } from "./utils/lazyWithRetry";
import { markAppMounted } from "./utils/registerAppRecovery";
import ErrorBoundary from "./components/ErrorBoundary";
import LoadingFallback from "./components/LoadingFallback";
import AppBootScreen from "./components/AppBootScreen";
import { Routes, Route, useLocation, Navigate } from "react-router-dom";
import { ClerkProvider, useAuth } from "@clerk/clerk-react";
import Topbar from "./scenes/global/Topbar";
import MobileChartChrome from "./scenes/global/MobileChartChrome";
import { isChartPageRoute } from "./scenes/ChartTemplates/chartPageMeta";
import Sidebar from "./scenes/global/Sidebar";
import BasicChart from "./scenes/ChartTemplates/BasicChart";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { ColorModeContext, useMode } from "./theme";
import SplashPage from "./scenes/splash";
import BitcoinWhitepaper from "./scenes/BitcoinWhitepaper";
import PublicChartGallery from "./scenes/PublicChartGallery";
import SeoLandingPage from "./scenes/seo/SeoLandingPage";
import LoginSignup from "./scenes/LoginSignup";
import SSOCallback from "./scenes/LoginSignup/SSOCallback";
import NewsletterUnsubscribe from "./scenes/NewsletterUnsubscribe";
import { applyPendingNewsletterOptIn } from "./utils/newsletterOptIn";
import useIsMobile from "./hooks/useIsMobile";
import ProtectedRoute from "./components/ProtectedRoute";
import AccountNavBar from "./scenes/global/AccountNavBar";
import { setClerkTokenGetter } from "./utils/clerkAuth";
import { loadStripe } from '@stripe/stripe-js';
import { SubscriptionProvider } from './contexts/SubscriptionContext';
import { useMemo } from "react";
import { FavoritesProvider } from './contexts/FavoritesContext';
import restrictToPaidSubscription from './scenes/RestrictToPaid';
import DataFreshnessBanner from './components/marketing/DataFreshnessBanner';
import { useClerkLoadRecovery } from './hooks/useClerkLoadRecovery';

// Lazy-load all chart components so the initial main bundle stays slim on public pages
const BitcoinPrice = lazyWithRetry(() => import("./components/BitcoinPrice"));
const TotalMarketCap = lazyWithRetry(() => import("./components/TotalMarketCap"));
const MarketCapDifference = lazyWithRetry(() => import("./components/TotalMarketCapDifference"));
const TailCurvature = lazyWithRetry(() => import("./components/TailCurvature"));
const BitcoinTransactionFees = lazyWithRetry(() => import("./components/BitcoinTransactionFees"));
const BitcoinDominance = lazyWithRetry(() => import("./components/BitcoinDominance"));
const Risk = lazyWithRetry(() => import("./components/BitcoinRisk"));
const EthereumRisk = lazyWithRetry(() => import("./components/EthereumRisk"));
const PiCycleTop = lazyWithRetry(() => import("./components/PiCycleTop"));
const FearAndGreed = lazyWithRetry(() => import("./components/FearAndGreed"));
const BitcoinLogRegression = lazyWithRetry(() => import("./components/BitcoinLogRegression"));
const BitcoinRiskColor = lazyWithRetry(() => import("./components/BitcoinRiskColor"));
const AssetRiskBandDuration = lazyWithRetry(() => import("./components/RiskTimeInBands"));
const AltcoinPrice = lazyWithRetry(() => import("./components/AltcoinPrice"));
const StockPrice = lazyWithRetry(() => import("./components/StockPrice"));
const StockRisk = lazyWithRetry(() => import("./components/StockRisk"));
const StockRiskColor = lazyWithRetry(() => import("./components/StockRiskColor"));
const AltcoinRisk = lazyWithRetry(() => import("./components/AltcoinRisk"));
const MarketCycles = lazyWithRetry(() => import("./components/MarketCycles"));
const FearAndGreedChart = lazyWithRetry(() => import("./components/FearAndGreedChart"));
const UsInflationChart = lazyWithRetry(() => import("./components/UsInflation"));
const UsInterestChart = lazyWithRetry(() => import("./components/UsInterest"));
const UsInitialClaimsChart = lazyWithRetry(() => import("./components/UsInitialClaims"));
const UsCombinedMacroChart = lazyWithRetry(() => import("./components/UsCombinedMacro"));
const FredSeriesChart = lazyWithRetry(() => import("./components/FredSeriesChart"));
const SP500ROI = lazyWithRetry(() => import("./components/SP500ROI"));
const Total2Chart = lazyWithRetry(() => import("./components/Total2Marketcap"));
const Total3Chart = lazyWithRetry(() => import("./components/Total3Marketcap"));

// Dev escape hatch - set REACT_APP_DEV_BYPASS_AUTH=true in .env.local
// (or .env) to develop charts and data features without any Clerk authentication.
const DEV_BYPASS_AUTH = process.env.REACT_APP_DEV_BYPASS_AUTH === 'true';

// Lazy load heavy charting components + scenes (code splitting for performance)
const Dashboard = lazyWithRetry(() => import('./scenes/dashboard'));
const MarketOverview = lazyWithRetry(() => import('./scenes/MarketOverview'));
const Subscription = lazyWithRetry(() => import('./scenes/Subscription'));
const Profile = lazyWithRetry(() => import('./scenes/Profile'));
const Settings = lazyWithRetry(() => import('./scenes/Settings'));
const ChangePassword = lazyWithRetry(() => import('./scenes/ChangePassword'));
const About = lazyWithRetry(() => import('./scenes/About'));
const Charts = lazyWithRetry(() => import('./components/ChartsThumbnails'));


const BitcoinROI = lazyWithRetry(() => import('./components/BitcoinROI'));
const RunningROI = lazyWithRetry(() => import('./components/RunningROI'));
const RunningROIRisk = lazyWithRetry(() => import('./components/RunningROIRisk'));
const MonthlyAverageROI = lazyWithRetry(() => import('./components/MonthlyAverageROI'));
const BitcoinMonthlyReturnsTable = lazyWithRetry(() => import('./components/MonthlyReturnsTable'));
const Bitcoin20WeekExtension = lazyWithRetry(() => import('./components/Bitcoin20WeekExtension'));
const SahmRecessionIndicator = lazyWithRetry(() => import('./components/SahmRecessionIndicator'));
const MarketHeatIndex = lazyWithRetry(() => import('./components/MarketHeatIndex'));
const BitcoinFloorEcho = lazyWithRetry(() => import('./components/BitcoinFloorEcho'));
const RecursiveApexDecay = lazyWithRetry(() => import('./components/RecursiveApexDecay'));

const FearAndGreed3D = lazyWithRetry(() => import('./components/FearAndGreed3D'));
const WorkbenchChart = lazyWithRetry(() => import('./components/Workbench'));
const BitcoinMvrvZScore = lazyWithRetry(() => import('./components/BitcoinMvrvZScore'));
const SP500DivUnrateChart = lazyWithRetry(() => import('./components/SP500DivUnrateChart'));
const HistoricalVolatility = lazyWithRetry(() => import('./components/HistoricalVolatility'));
const PuellMultiple = lazyWithRetry(() => import('./components/PuellMultiple'));
const AltcoinSeasonIndexChart = lazyWithRetry(() => import('./components/AltcoinSeasonIndexChart'));
const OnChainHistoricalRisk = lazyWithRetry(() => import('./components/OnChainHistoricalRisk'));
const BitcoinTxMvrvChart = lazyWithRetry(() => import('./components/BitcoinTxMvrv'));
const DynamicDCASimulator = lazyWithRetry(() => import('./components/DynamicDCASimulator'));
const UKUnemploymentChart = lazyWithRetry(() => import('./components/UKUnemployment'));
const UKClaimantCountChart = lazyWithRetry(() => import('./components/UKClaimantCount'));
const UKEarningsChart = lazyWithRetry(() => import('./components/UKEarnings'));
const UKPopulationChart = lazyWithRetry(() => import('./components/UKPopulation'));
const UKWorkforceJobsChart = lazyWithRetry(() => import('./components/UKWorkforceJobs'));
const UKBusinessCountsChart = lazyWithRetry(() => import('./components/UKBusinessCounts'));
const UKJSAByAgeChart = lazyWithRetry(() => import('./components/UKJSAByAge'));
const UKJSAByEthnicityChart = lazyWithRetry(() => import('./components/UKJSAByEthnicity'));
const UKLabourByAgeChart = lazyWithRetry(() => import('./components/UKLabourByAge'));
const UKPublicPrivateChart = lazyWithRetry(() => import('./components/UKPublicPrivateEmployment'));
const UKAPSWorkplaceChart = lazyWithRetry(() => import('./components/UKApsWorkplace'));
const UKEsaClaimantsChart = lazyWithRetry(() => import('./components/UKEsaClaimants'));

/**
 * Route Configuration for the entire app.
 * This replaces the previous 800+ lines of repetitive <Route> JSX.
 * Much easier to maintain, review, and extend.
 */
/** Canonical public homepage — splash content lives here for SEO and routing. */
export const HOME_PATH = "/";

export const PUBLIC_ROUTE_PATHS = [
  HOME_PATH,
  "/splash", // legacy; 301 + client redirect to HOME_PATH
  "/login-signup",
  "/sso-callback",
  "/newsletter/unsubscribe",
  "/chart-gallery",
  "/bitcoin-whitepaper",
  "/100-day-window", // retired; 301 + client redirect to HOME_PATH
  "/bitcoin-analytics",
  "/on-chain-metrics",
  "/crypto-charts-tools",
];

const appRoutes = [
  // Public routes (no auth required)
  { path: HOME_PATH, element: <SplashPage />, public: true },
  { path: "/splash", element: <Navigate to={HOME_PATH} replace />, public: true },
  { path: "/login-signup", element: <LoginSignup />, public: true },
  { path: "/sso-callback", element: <SSOCallback />, public: true },
  { path: "/newsletter/unsubscribe", element: <NewsletterUnsubscribe />, public: true },
  { path: "/chart-gallery", element: <PublicChartGallery />, public: true },
  { path: "/bitcoin-whitepaper", element: <BitcoinWhitepaper />, public: true },
  { path: "/100-day-window", element: <Navigate to={HOME_PATH} replace />, public: true },
  { path: "/bitcoin-analytics", element: <SeoLandingPage />, public: true },
  { path: "/on-chain-metrics", element: <SeoLandingPage />, public: true },
  { path: "/crypto-charts-tools", element: <SeoLandingPage />, public: true },

  // Core protected scenes (not using BasicChart wrapper)
  { path: "/dashboard", component: Dashboard, protected: true, props: (ctx) => ({ isMobile: ctx.isMobile, isSidebar: ctx.isSidebar }) },
  // MarketOverview is a premium (paid) page. requirePaid ensures the restrictToPaidSubscription HOC
  // is applied at route level (consistent with workbench + premium FRED routes). The individual
  // data fetches it triggers (mvrv, altcoin-season-index, sp500-div-unrate) are also premium-only.
  { path: "/market-overview", component: MarketOverview, protected: true, requirePaid: true },
  { path: "/charts", component: Charts, protected: true },
  { path: "/about", component: About, protected: true },
  { path: "/profile", component: Profile, protected: true },
  { path: "/subscription", component: Subscription, protected: true },
  { path: "/settings", component: Settings, protected: true },
  { path: "/change-password", component: ChangePassword, protected: true },

  // Simple protected chart routes using BasicChart
  { path: "/btc-20-ext", component: Bitcoin20WeekExtension, useBasicChart: true, protected: true },
  { path: "/bitcoin", component: BitcoinPrice, useBasicChart: true, protected: true },
  { path: "/market-heat-index", component: MarketHeatIndex, useBasicChart: true, protected: true, basicChartProps: { chartMinHeight: "660px" } },
  { path: "/bitcoin-floor-echo", component: BitcoinFloorEcho, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { chartMinHeight: "660px" } },
  { path: "/total", component: TotalMarketCap, useBasicChart: true, protected: true },
  { path: "/total2", component: Total2Chart, useBasicChart: true, protected: true },
  { path: "/total3", component: Total3Chart, useBasicChart: true, protected: true },
  { path: "/total-difference", component: MarketCapDifference, useBasicChart: true, protected: true },
  { 
    path: "/tail-curvature", 
    component: TailCurvature, 
    useBasicChart: true, 
    protected: true,
    basicChartProps: { chartMinHeight: "clamp(420px, 68vh, 860px)" }
  },
  { path: "/bitcoin-fees", component: BitcoinTransactionFees, useBasicChart: true, protected: true },
  { path: "/bitcoin-dominance", component: BitcoinDominance, useBasicChart: true, protected: true },
  { path: "/bitcoin-roi", component: BitcoinROI, useBasicChart: true, protected: true },
  { path: "/sp500-roi", component: SP500ROI, useBasicChart: true, protected: true },
  { path: "/running-roi", component: RunningROI, useBasicChart: true, protected: true },
  { path: "/running-roi-risk", component: RunningROIRisk, useBasicChart: true, protected: true },
  { path: "/historical-volatility", component: HistoricalVolatility, useBasicChart: true, protected: true },
  { path: "/monthly-returns", component: BitcoinMonthlyReturnsTable, useBasicChart: true, protected: true },
  { path: "/monthly-average-roi", component: MonthlyAverageROI, useBasicChart: true, protected: true },
  { path: "/btc-mvrv-z", component: BitcoinMvrvZScore, useBasicChart: true, protected: true },

  { path: "/puell-multiple", component: PuellMultiple, useBasicChart: true, protected: true },
  { path: "/risk", component: Risk, useBasicChart: true, protected: true },
  { path: "/risk-eth", component: EthereumRisk, useBasicChart: true, protected: true },
  { path: "/pi-cycle", component: PiCycleTop, useBasicChart: true, protected: true },
  { path: "/fear-and-greed", component: FearAndGreed, useBasicChart: true, protected: true },
  { path: "/fear-and-greed-3d", component: FearAndGreed3D, useBasicChart: true, protected: true },
  { path: "/logarithmic-regression", component: BitcoinLogRegression, useBasicChart: true, protected: true },
  { path: "/risk-color", component: BitcoinRiskColor, useBasicChart: true, protected: true },
  { path: "/risk-bands", component: AssetRiskBandDuration, useBasicChart: true, protected: true },
  { path: "/altcoin-price", component: AltcoinPrice, useBasicChart: true, protected: true },
  { path: "/stocks", component: StockPrice, useBasicChart: true, protected: true, props: { defaultSelectedCoin: 'TSLA' } },
  { path: "/tsla", component: StockPrice, useBasicChart: true, protected: true, props: { defaultSelectedCoin: 'TSLA' } },
  { path: "/stock-risk", component: StockRisk, useBasicChart: true, protected: true },
  { path: "/stock-risk-color", component: StockRiskColor, useBasicChart: true, protected: true },
  { path: "/altcoin-risk", component: AltcoinRisk, useBasicChart: true, protected: true },
  { path: "/market-cycles", component: MarketCycles, useBasicChart: true, protected: true },
  // Free while open-access promo is on; add requirePaid: true when the paywall returns.
  { path: "/recursive-apex-decay", component: RecursiveApexDecay, useBasicChart: true, protected: true, basicChartProps: { chartMinHeight: "clamp(520px, 72vh, 960px)" } },
  { path: "/fear-and-greed-chart", component: FearAndGreedChart, useBasicChart: true, protected: true },
  { path: "/us-inflation", component: UsInflationChart, useBasicChart: true, protected: true },
  { path: "/us-interest", component: UsInterestChart, useBasicChart: true, protected: true },
  { path: "/us-combined-macro", component: UsCombinedMacroChart, useBasicChart: true, protected: true },
  { path: "/us-initial-claims", component: UsInitialClaimsChart, useBasicChart: true, protected: true },
  { path: "/uk-unemployment", component: UKUnemploymentChart, useBasicChart: true, protected: true },
  { path: "/uk-claimants", component: UKClaimantCountChart, useBasicChart: true, protected: true },
  { path: "/uk-earnings", component: UKEarningsChart, useBasicChart: true, protected: true },
  { path: "/uk-population", component: UKPopulationChart, useBasicChart: true, protected: true },
  { path: "/uk-workforce-jobs", component: UKWorkforceJobsChart, useBasicChart: true, protected: true },
  { path: "/uk-business-counts", component: UKBusinessCountsChart, useBasicChart: true, protected: true },
  { path: "/uk-jsa-age", component: UKJSAByAgeChart, useBasicChart: true, protected: true },
  { path: "/uk-jsa-ethnicity", component: UKJSAByEthnicityChart, useBasicChart: true, protected: true },
  { path: "/uk-labour-by-age", component: UKLabourByAgeChart, useBasicChart: true, protected: true },
  { path: "/uk-public-private", component: UKPublicPrivateChart, useBasicChart: true, protected: true },
  { path: "/uk-aps-workplace", component: UKAPSWorkplaceChart, useBasicChart: true, protected: true },
  { path: "/uk-esa-claimants", component: UKEsaClaimantsChart, useBasicChart: true, protected: true },
  { path: "/tx-mvrv", component: BitcoinTxMvrvChart, useBasicChart: true, protected: true, basicChartProps: { chartMinHeight: "660px" } },
  { path: "/on-chain-historical-risk", component: OnChainHistoricalRisk, useBasicChart: true, protected: true },
  { path: "/altcoin-season-index", component: AltcoinSeasonIndexChart, useBasicChart: true, protected: true },
  { path: "/sp500unrate", component: SP500DivUnrateChart, useBasicChart: true, protected: true },

  // Premium-only routes (wrapped with restrictToPaidSubscription)
  { path: "/fred/sahm-recession-indicator", component: SahmRecessionIndicator, useBasicChart: true, requirePaid: true, protected: true },
  { path: "/workbench", component: WorkbenchChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "UMCSENT", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true, explanation: "Create your own indicator by choosing your own data series' to compare." } },
  { path: "/dynamic-dca", component: DynamicDCASimulator, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { chartMinHeight: "auto" } },

  // Many Fred series premium routes - defined with props for clarity
  { path: "/fred/fed-funds-rate", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "DFF", chartType: "line", valueFormatter: (v) => `${v.toFixed(2)}%`, explanation: "This chart shows the daily Effective Federal Funds Rate in the United States, set by the Federal Reserve.", showSP500Overlay: true } },
  { path: "/fred/sp500", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "SP500", chartType: "area", enableTechnicalIndicators: true, enableAssetOverlay: true, defaultOverlaySeriesId: "BTC", valueFormatter: (v) => v.toLocaleString() } },
  { path: "/fred/recession-indicator", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "USRECD", chartType: "histogram", enableAssetOverlay: true, defaultOverlaySeriesId: "SP500", valueFormatter: (v) => (v === 1 ? "Recession" : "No Recession"), defaultScaleMode: 0 } },
  { path: "/fred/cpi", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "CPIAUCSL", chartType: "area", valueFormatter: (v) => v.toLocaleString(), explanation: "The Consumer Price Index (CPI) for All Urban Consumers...", showSP500Overlay: true } },
  { path: "/fred/unemployment-rate", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "UNRATE", chartType: "area", valueFormatter: (v) => `${v.toFixed(1)}%`, showSP500Overlay: true } },
  { path: "/fred/10-year-treasury", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "DGS10", chartType: "line", valueFormatter: (v) => `${v.toFixed(2)}%`, showSP500Overlay: true } },
  { path: "/fred/10y-2y-spread", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "T10Y2Y", chartType: "line", valueFormatter: (v) => `${v.toFixed(2)}%`, showSP500Overlay: true } },
  { path: "/fred/5y-inflation-expectation", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "T5YIE", chartType: "line", valueFormatter: (v) => `${v.toFixed(2)}%`, showSP500Overlay: true } },
  { path: "/fred/euro-dollar", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "DEXUSEU", chartType: "line", valueFormatter: (v) => v.toFixed(4), showSP500Overlay: true } },
  { path: "/fred/crude-oil", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "DCOILWTICO", chartType: "area", valueFormatter: (v) => `$${v.toFixed(2)}`, showSP500Overlay: true } },
  { path: "/fred/producer-price", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "PPIACO", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true } },
  { path: "/fred/nonfarm-payrolls", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "PAYEMS", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true, explanation: "The monthly total nonfarm payroll employment in the U.S...." } },
  { path: "/fred/gdp", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "GDPC1", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true } },
  { path: "/fred/gdp-growth", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "A191RL1Q225SBEA", chartType: "area", valueFormatter: (v) => `${v.toFixed(2)}%`, showSP500Overlay: true } },
  { path: "/fred/m1-money-supply", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "M1SL", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true } },
  { path: "/fred/m2-money-supply", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "M2SL", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true } },
  { path: "/fred/consumer-sentiment", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "UMCSENT", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true } },
  { path: "/fred/vix", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "VIXCLS", chartType: "area", valueFormatter: (v) => v.toFixed(2), showSP500Overlay: true } },
  { path: "/fred/ted-spread", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "TEDRATE", chartType: "line", valueFormatter: (v) => `${v.toFixed(2)}%`, showSP500Overlay: true } },
  { path: "/fred/yen-dollar", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "DEXJPUS", chartType: "line", valueFormatter: (v) => v.toFixed(2), showSP500Overlay: true } },
  { path: "/fred/pound-dollar", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "DEXUSUK", chartType: "line", valueFormatter: (v) => v.toFixed(4), showSP500Overlay: true } },
  { path: "/fred/cad-dollar", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "DEXCAUS", chartType: "line", valueFormatter: (v) => v.toFixed(4), showSP500Overlay: true } },
  { path: "/fred/chicago-fed-index", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "CFNAI", chartType: "area", valueFormatter: (v) => v.toFixed(2), showSP500Overlay: true } },
  { path: "/fred/economic-policy-uncertainty", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "USEPUINDXD", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true } },
  { path: "/fred/housing-starts", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "HOUST", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true } },
  { path: "/fred/case-shiller", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "CSUSHPINSA", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true } },
  { path: "/fred/nikkei-225", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "NIKKEI225", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true } },
  { path: "/fred/german-bond-yield", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "IRLTLT01DEM156N", chartType: "line", valueFormatter: (v) => `${v.toFixed(2)}%`, showSP500Overlay: true } },
  { path: "/fred/fed-balance-sheet", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "WALCL", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true, explanation: "Federal Reserve total assets (WALCL). Key liquidity series for crypto cycles." } },
  { path: "/fred/core-pce", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "PCEPILFE", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true, explanation: "Core PCE is the Fed's preferred inflation measure (ex food and energy)." } },
  { path: "/fred/core-cpi", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "CPILFESL", chartType: "area", valueFormatter: (v) => v.toLocaleString(), showSP500Overlay: true, explanation: "Core CPI excludes food and energy from consumer prices." } },
  { path: "/fred/mortgage-30y", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "MORTGAGE30US", chartType: "line", valueFormatter: (v) => `${v.toFixed(2)}%`, showSP500Overlay: true, explanation: "Average 30-year fixed mortgage rate in the United States." } },
  { path: "/fred/trade-weighted-dollar", component: FredSeriesChart, useBasicChart: true, requirePaid: true, protected: true, basicChartProps: { seriesId: "DTWEXBGS", chartType: "line", valueFormatter: (v) => v.toFixed(2), showSP500Overlay: true, explanation: "Trade Weighted U.S. Dollar Index: Broad, Goods. Dollar strength vs major partners." } },

  // Catch-all
  { path: "*", element: <Navigate to="/dashboard" replace /> },
];

// Cache wrapped paid components so createRouteElement returns a stable component
// identity across AppContent re-renders (prevents unmounting/remounting paid charts
// whenever the sidebar, theme, or shell state updates).
const paidComponentCache = new WeakMap();
function getPaidComponent(Comp) {
  if (!paidComponentCache.has(Comp)) {
    paidComponentCache.set(Comp, restrictToPaidSubscription(Comp));
  }
  return paidComponentCache.get(Comp);
}

// Helper to turn a route config entry into the correct React element with wrappers
function createRouteElement(route, context = {}) {
  let el;

  if (route.element) {
    el = route.element;
  } else if (route.component) {
    const Comp = route.component;
    const props = typeof route.props === "function" ? route.props(context) : (route.props || {});

    if (route.useBasicChart) {
      const ChartComp = route.requirePaid ? getPaidComponent(Comp) : Comp;
      el = <BasicChart ChartComponent={ChartComp} {...(route.basicChartProps || {})} {...props} />;
    } else {
      // For non-basic-chart routes, apply paid restriction (if any) to the *component*
      // before creating the element. This fixes the previous bug where we were
      // passing an already-created element to restrictToPaidSubscription().
      let CompToUse = Comp;
      if (route.requirePaid) {
        CompToUse = getPaidComponent(Comp);
      }
      el = <CompToUse {...props} />;
    }
  }

  if (route.protected && !route.public) {
    el = <ProtectedRoute>{el}</ProtectedRoute>;
  }

  return el;
}

// Stripe Context
const StripeContext = createContext(null);
const stripePublishableKey = process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY;
if (!stripePublishableKey) {
  throw new Error("Missing Stripe Publishable Key");
}
const PUBLISHABLE_KEY = process.env.REACT_APP_CLERK_PUBLISHABLE_KEY;
if (!PUBLISHABLE_KEY) {
  throw new Error("Missing Clerk Publishable Key");
}

// New AuthWrapper to isolate useAuth and useUser
const AuthWrapper = memo(() => {
  // Hooks must always be called unconditionally (top of component, same order every render)
  // to satisfy react-hooks/rules-of-hooks. We call them first, then decide what to render.
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const location = useLocation();
  const isPublicRoute = PUBLIC_ROUTE_PATHS.includes(location.pathname);
  const isAuthPage =
    location.pathname === "/login-signup" || location.pathname === "/sso-callback";
  // Soft-lock guard: browser wake / hung Clerk session revalidation used to leave
  // this gate on AppBootScreen forever until a manual refresh.
  // Marketing public pages render without waiting for Clerk — do not auto-reload them.
  // Login / SSO still need Clerk, so recover there even though they are public.
  const { stuck: clerkLoadStuck, hardReload } = useClerkLoadRecovery(
    DEV_BYPASS_AUTH || isLoaded,
    { enableAutoRecover: !isPublicRoute || isAuthPage }
  );

  // Register token getter once on mount (reads live Clerk session each call).
  useEffect(() => {
    if (DEV_BYPASS_AUTH) return;
    setClerkTokenGetter(async () => {
      if (window.Clerk?.session) {
        return window.Clerk.session.getToken();
      }
      return null;
    });
  }, []);

  useEffect(() => {
    if (DEV_BYPASS_AUTH || !isSignedIn) return;
    applyPendingNewsletterOptIn(getToken).catch((err) => {
      console.error("Pending newsletter opt-in failed:", err);
    });
  }, [isSignedIn, getToken]);

  if (DEV_BYPASS_AUTH) {
    // Dev escape hatch: run the entire app (including all protected charts)
    // without any Clerk authentication. Perfect for local chart/data work.
    return <AppContent />;
  }

  // Never hard-block public pages on Clerk. After laptop boot / Brave session
  // restore, Clerk can hang for a long time (or forever if third-party scripts
  // are delayed). Public marketing pages and free content should still render.
  // Protected routes keep the boot gate + recovery UI.
  if (!isLoaded && !isPublicRoute) {
    return (
      <AppBootScreen
        message="Loading..."
        stuck={clerkLoadStuck}
        onReload={hardReload}
      />
    );
  }
  // Only redirect after Clerk has finished loading so we do not bounce
  // authenticated users to splash while session restore is still in flight.
  if (isLoaded && !isSignedIn && !isPublicRoute) {
    return <Navigate to={HOME_PATH} replace state={{ from: location }} />;
  }
  return <AppContent />;
});

const AppContent = memo(() => {
  const [theme, colorMode] = useMode();
  const isMobile = useIsMobile();
  const [isSidebar, setIsSidebar] = useState(!isMobile);
  const location = useLocation();
  const isDashboardTopbar = location.pathname === "/dashboard";
  const isSplashPage = location.pathname === HOME_PATH;
  const isLoginSignupPage = location.pathname === "/login-signup";
  const isSsoCallbackPage = location.pathname === "/sso-callback";
  const seoLandingPaths = ["/bitcoin-analytics", "/on-chain-metrics", "/crypto-charts-tools"];
  const isStandalonePublicPage =
    isSplashPage ||
    isLoginSignupPage ||
    isSsoCallbackPage ||
    location.pathname === "/newsletter/unsubscribe" ||
    location.pathname === "/bitcoin-whitepaper" ||
    location.pathname === "/chart-gallery" ||
    seoLandingPaths.includes(location.pathname);
  // Memoize theme and colorMode to prevent unnecessary updates
  const memoizedTheme = useMemo(() => theme, [theme]);
  const memoizedColorMode = useMemo(() => colorMode, [colorMode]);
  // Lazy-load Stripe only when visiting /subscription so ad/tracking blockers
  // (Brave Shields, Firefox Strict, uBlock, Pi-hole) never crash unrelated pages.
  const [stripe, setStripe] = useState(null);
  useEffect(() => {
    if (stripe || location.pathname !== "/subscription") return;
    let cancelled = false;
    loadStripe(stripePublishableKey)
      .then((stripeInstance) => {
        if (!cancelled && stripeInstance) {
          setStripe(stripeInstance);
        }
      })
      .catch((error) => {
        console.warn("Stripe failed to load (may be blocked by privacy extension):", error?.message || error);
      });
    return () => {
      cancelled = true;
    };
  }, [location.pathname, stripe]);
  useEffect(() => {
    setIsSidebar(!isMobile);
  }, [isMobile]);
  // Determine if sidebar and topbar should be rendered
  const userMenuRoutes = ["/profile", "/subscription", "/settings", "/change-password"];
  const isUserMenuPage = userMenuRoutes.includes(location.pathname);
  const shouldHideTopbar = isChartPageRoute(location.pathname);
  const shouldRenderTopbar = !isStandalonePublicPage && !isUserMenuPage && !shouldHideTopbar;
  const showMobileChartChrome =
    isMobile && shouldHideTopbar && !isStandalonePublicPage && !isUserMenuPage;
  return (
    <StripeContext.Provider value={stripe}>
      <ColorModeContext.Provider value={memoizedColorMode}>
        <ThemeProvider theme={memoizedTheme}>
          <SubscriptionProvider> {/* Removed user and isSignedIn props */}
            <FavoritesProvider> {/* Removed user and isSignedIn props */}
              <CssBaseline />
              {DEV_BYPASS_AUTH && (
                <div style={{
                  background: '#1e3a2f',
                  color: '#4ade80',
                  textAlign: 'center',
                  padding: '4px 8px',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                  borderBottom: '1px solid #166534'
                }}>
                  DEV MODE: Clerk + subscription checks bypassed (REACT_APP_DEV_BYPASS_AUTH=true). All charts (including premium) available locally.
                </div>
              )}
              {/* In-app data freshness for signed-in shell only (public health endpoint). */}
              {!isStandalonePublicPage && <DataFreshnessBanner />}
              <div className="app" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
                {/* Render Topbar or AccountNavBar only if signed in */}
                {shouldRenderTopbar && (
                  <Topbar
                    setIsSidebar={setIsSidebar}
                    isSidebar={isSidebar}
                    isDashboardTopbar={isDashboardTopbar}
                  />
                )}
                {isUserMenuPage && <AccountNavBar />}
                {showMobileChartChrome && <MobileChartChrome setIsSidebar={setIsSidebar} />}
                <div style={{ display: "flex", flex: 1 }}>
                  {/* Render Sidebar only if signed in */}
                  {!isStandalonePublicPage && !isUserMenuPage && (
                    <div
                      className="sidebar"
                      style={{
                        position: isMobile ? "fixed" : "sticky",
                        top: 0,
                        zIndex: 1100,
                        width: isMobile ? (isSidebar ? "270px" : "0") : "270px",
                      }}
                    >
                      <Sidebar isSidebar={isSidebar} setIsSidebar={setIsSidebar} />
                    </div>
                  )}
                  <main className="content" style={{ flex: 1, minWidth: 0, maxWidth: '100%', overflowX: 'hidden' }}>
                    {/* Adjust spacing for Topbar or AccountNavBar */}
                    {shouldRenderTopbar ? (
                      <div style={{ height: isMobile ? "65px" : "85px" }} />
                    ) : shouldHideTopbar ? (
                      isMobile ? (
                        <div className="mobile-chart-chrome-spacer" />
                      ) : (
                        <div style={{ height: "16px" }} />
                      )
                    ) : null}
                    {isUserMenuPage && <div style={{ height: "65px" }} />}
                    <ErrorBoundary fallbackMessage="The main application area failed to load.">
                      <Suspense fallback={<LoadingFallback message="Loading..." fullScreen />}>
                      <Routes>
                      {/* All routes are now driven by the appRoutes config + createRouteElement helper above.
                          This replaced ~850 lines of repetitive manual <Route> definitions. */}
                      {appRoutes.map((route) => (
                        <Route
                          key={route.path}
                          path={route.path}
                          element={createRouteElement(route, { isMobile, isSidebar })}
                        />
                      ))}
                    </Routes>
                      </Suspense>
                    </ErrorBoundary>
                  </main>
                </div>
              </div>
            </FavoritesProvider>
          </SubscriptionProvider>
        </ThemeProvider>
      </ColorModeContext.Provider>
    </StripeContext.Provider>
  );
});

const App = memo(() => {
  useEffect(() => {
    markAppMounted();
  }, []);

  // Do not pass `domain` here. That prop is for Clerk satellite apps.
  // The live publishable key already points at clerk.cryptological.app (FAPI).
  // Passing domain on the primary site can leave isLoaded false forever on mobile.
  return (
    <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
      <AuthWrapper />
    </ClerkProvider>
  );
});

export default App;
export { StripeContext };