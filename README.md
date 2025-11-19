# FlightTrystero

A React application built with Vite, featuring 3D graphics and real-time interactions.

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## GitHub Pages Deployment

This project is configured to automatically deploy to GitHub Pages when changes are pushed to the `main` branch.

### Automatic Deployment

The GitHub Actions workflow (`.github/workflows/deploy-gh-pages.yml`) will:
1. Build the application with production settings
2. Deploy the built files to GitHub Pages

### Manual Deployment

You can also manually trigger a deployment:
1. Go to the "Actions" tab in the GitHub repository
2. Select the "Deploy to GitHub Pages" workflow
3. Click "Run workflow"

### Accessing the Deployed Site

Once deployed, the site will be available at:
https://undertaker-afk.github.io/FlightTrystero/

### Configuration

The application is configured with the base path `/FlightTrystero/` for GitHub Pages deployment. This is automatically applied when building with `NODE_ENV=production`.

## License

MIT
