# Personal Inflation India

> **Personalized inflation tracking beyond headline CPI.** Understand how inflation truly impacts *your* household by entering your spending patterns and actual price changes you experience.

![React](https://img.shields.io/badge/React-18-blue) ![Vite](https://img.shields.io/badge/Vite-5-green) ![License](https://img.shields.io/badge/License-MIT-orange)

## Why This Matters

India's official CPI (Consumer Price Index) treats inflation as a one-size-fits-all number. But inflation doesn't affect everyone equally:

- **Healthcare** costs for you might rise 15%/year, but CPI underweights them
- **Private school fees** spike 12%/year, yet remain underrepresented  
- **Domestic help** inflation (informal sector) is completely invisible to CPI
- **Food delivery & ride-hailing** were only added to CPI in 2024

**This tool lets you see your real inflation rate** — the one that actually matters to your household, not government statistics.

## Quick Start

```bash
# Install dependencies
npm install

# Run locally at http://localhost:5173
npm run dev

# Build for production
npm run build

# Preview the production build
npm run preview
```

## Story

I watched a podcast discussing how India's CPI and inflation numbers often don't represent different groups of people fairly — how generalized numbers can mislead, similar to how BMI fails for individuals. That conversation inspired me.

As a 3rd-year BTech student from Bangalore, I paused my exam prep to build this: **a website where people enter their own details and get a personalized understanding of inflation impact** instead of relying on broad national averages.

Core belief: Excessive generalization creates misleading results. This tool helps people see how inflation truly affects *their* household — not just what headlines claim.

## How It Works

### Step 1: Income
Enter your monthly take-home income.

### Step 2: Spending
Adjust spending amounts across 13 categories (Food, Housing, Healthcare, Education, Transport, etc.) with 100+ subcategories tracked.

### Step 3: Price Changes
Set the actual price increases *you've* experienced in the last 12 months for each category.

### Step 4: Results
See:
- **Your personal inflation rate** (weighted by your spending)
- **Your gap vs official CPI** (Am I hit harder?)
- **CPI blind spots cost** (Impact from invisible categories)
- **Biggest inflation drivers** (What's hurting your budget most?)
- **Spending breakdown** (Donut chart of your allocation)

## Key Insights

### What's In CPI vs What's Missed

✅ **Tracked in CPI:**
- Food staples (rice, vegetables, dal)
- Fuel (petrol, diesel, CNG)
- Utilities (electricity, water)
- Clothing
- Transportation (now includes ride-hailing)

❌ **Missing or Underweighted:**
- Domestic help wages (₹3,000–13%/year inflation)
- Private school fee hikes (12%/year)
- Health insurance premiums (15–25%/year)
- Mental health services
- Pet care
- Gym memberships
- Property prices
- Coaching/tutoring fees

## Features

- **100+ expense categories** across food, housing, healthcare, education, transport, personal care, lifestyle, and more
- **Real-time calculations** of weighted personal inflation
- **Visual insights** with donut charts and inflation driver bars
- **CPI status indicators** showing what's tracked, partially tracked, or missing
- **Responsive design** optimized for desktop and mobile
- **Vercel Analytics & Speed Insights** for production monitoring

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 + Vite 5 |
| **Visualization** | Chart.js |
| **Styling** | CSS (variables-based design system) |
| **Monitoring** | Vercel Analytics + Speed Insights |
| **Deployment** | Vercel |

## Project Structure

```
.
├── index.html                    # Entry point
├── personal_inflation_india.jsx  # Main app component
├── src/
│   ├── main.jsx                  # React root & analytics setup
│   └── styles.css                # Global styles & design tokens
├── vite.config.js                # Vite configuration
├── vercel.json                   # Vercel deployment config
├── package.json                  # Dependencies
└── README.md                     # This file
```

## Deployment

### Prerequisites
- Node.js 18+
- npm/yarn

### Deploy to Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy from project root
vercel
```

The `vercel.json` file is pre-configured with:
- Build command: `npm run build`
- Output directory: `dist`

### Manual Deployment

1. Build: `npm run build`
2. Upload the `dist/` folder to any static hosting (Netlify, GitHub Pages, AWS S3, etc.)

## Environment & Dependencies

### Required
- Node.js 18+ (for ES modules support)
- npm 9+

### Production Dependencies
- `react@^18.3.1`
- `react-dom@^18.3.1`
- `chart.js@^4.5.0`
- `@vercel/analytics@^2.0.1`
- `@vercel/speed-insights@^1.0.0`

### Dev Dependencies
- `vite@^5.4.10`
- `@vitejs/plugin-react@^4.3.4`

## Scripts

```bash
npm run dev          # Start dev server
npm run build        # Production build (Vite)
npm run preview      # Preview production build locally
npm install          # Install dependencies
```

## Performance

- **Bundle size**: ~398 KB (JS) + 3.46 KB (CSS)
- **Build time**: ~2.5 seconds
- **Module count**: 37 (Vite-optimized)
- **Metrics**: Vercel Analytics + Core Web Vitals tracking

## Known Limitations

- **Offline mode**: App requires internet access
- **Data persistence**: Resets on page refresh (no localStorage)
- **Mobile**: Optimized for 375px+ widths
- **Browser support**: Modern browsers (ES2020+)

## Contributing

This is a personal project, but insights and bug reports are welcome! Feel free to:
- Open an issue for bugs or suggestions
- Fork and create a PR for improvements
- Share this tool with people who'd find it useful

## Roadmap

- [ ] Save/export results as PDF
- [ ] Compare multiple scenarios
- [ ] Historical CPI data visualization
- [ ] Crowdsourced price data per city
- [ ] Mobile app (React Native)
- [ ] Multi-language support (Hindi, Tamil, etc.)

## License

MIT License — See [LICENSE](LICENSE) for details.

## Author

**Kumar Srinidhi**

Building tools to solve real-world problems that affect everyday people.

- **GitHub**: [@KumarSrinidhi](https://github.com/KumarSrinidhi/)
- **LinkedIn**: [kumar-s-r-rao-205b48336](https://www.linkedin.com/in/kumar-s-r-rao-205b48336/)

---

## Support

If you find this tool helpful, consider:
- ⭐ Starring the repo
- 📢 Sharing with friends/colleagues who'd benefit
- 💬 Providing feedback

**Built with ❤️ in Bangalore**
