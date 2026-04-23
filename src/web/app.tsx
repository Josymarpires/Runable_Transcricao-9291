import { Route, Switch, Redirect } from "wouter";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import { authClient } from "./lib/auth";

// Pages
import Index from "./pages/index";
import Historico from "./pages/historico";
import Configuracoes from "./pages/configuracoes";
import TranscricaoPage from "./pages/transcricao";
import SignIn from "./pages/sign-in";
import SignUp from "./pages/sign-up";
import ResetPassword from "./pages/reset-password";
import Seguranca from "./pages/seguranca";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#08080f" }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #d4a853, #b8861f)" }}>
            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" style={{ color: "#08080f" }} />
          </div>
          <p className="text-xs" style={{ color: "#71717a" }}>Carregando...</p>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    return <Redirect to="/sign-in" />;
  }

  return <Component />;
}

function App() {
  return (
    <Provider>
      <Switch>
        {/* Public routes */}
        <Route path="/sign-in" component={SignIn} />
        <Route path="/sign-up" component={SignUp} />
        <Route path="/reset-password" component={ResetPassword} />

        {/* Protected routes */}
        <Route path="/" component={() => <ProtectedRoute component={Index} />} />
        <Route path="/historico" component={() => <ProtectedRoute component={Historico} />} />
        <Route path="/configuracoes" component={() => <ProtectedRoute component={Configuracoes} />} />
        <Route path="/seguranca" component={() => <ProtectedRoute component={Seguranca} />} />
        <Route path="/transcricao/:id" component={() => <ProtectedRoute component={TranscricaoPage} />} />

        {/* Fallback */}
        <Route component={() => <Redirect to="/" />} />
      </Switch>
      {import.meta.env.DEV && <AgentFeedback />}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
