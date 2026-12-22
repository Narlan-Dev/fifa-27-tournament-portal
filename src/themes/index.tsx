import { ReactNode } from 'react';

import { createTheme, StyledEngineProvider, ThemeProvider } from '@mui/material/styles';

// Mirrors the tokens in styles/tokens.css. CssBaseline is not used: the page styles own the base elements.
const theme = createTheme({
  palette: {
    primary: { main: '#0A3A2C', contrastText: '#F7FBF5' },
    secondary: { main: '#C2F45B', contrastText: '#0A3A2C' },
    background: { default: '#EDF3EC', paper: '#F7FBF5' },
    text: { primary: '#0A3A2C', secondary: '#426154' }
  },
  typography: { fontFamily: "'Manrope', 'Segoe UI', sans-serif" }
});

export default function ThemeCustomization({ children }: { children: ReactNode }) {
  return (
    <StyledEngineProvider injectFirst>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </StyledEngineProvider>
  );
}
