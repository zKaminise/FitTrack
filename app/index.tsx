import { Redirect } from 'expo-router';

/**
 * Entry redirect. For the MVP demo we land directly on Treinos so the core
 * §89 flow is immediately reachable. Auth (Supabase) will gate this later —
 * the login/onboarding routes exist under (auth)/(onboarding) for wiring.
 */
export default function Index() {
  return <Redirect href="/(tabs)/workouts" />;
}
