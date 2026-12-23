import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

// Defines the two themes supported by BookHub.
export type Theme = "light" | "dark";

// Defines the theme information shared across the application.
interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

// Stores the current theme and its update function.
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

// Reads the saved theme preference when the application starts.
// Light mode is the default for first-time visitors.
function getInitialTheme(): Theme {
  try {
    const savedTheme = localStorage.getItem("bookhub-theme");

    return savedTheme === "dark" ? "dark" : "light";
  } catch {
    // Continue using light mode if browser storage is unavailable.
    return "light";
  }
}

// Provides the selected theme to all child components.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  // Applies the selected theme and persists the preference.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");

    try {
      localStorage.setItem("bookhub-theme", theme);
    } catch {
      // The theme still works for this session if storage is unavailable.
    }

    // Keeps the browser's address-bar theme color consistent.
    const themeColor = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );

    themeColor?.setAttribute(
      "content",
      theme === "dark" ? "#0f172a" : "#ffffff",
    );
  }, [theme]);

  // Switches between light and dark mode.
  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === "light" ? "dark" : "light"));
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Gives components access to the shared theme state.
export function useTheme() {
  const context = useContext(ThemeContext);

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
}
