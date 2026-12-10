import React from "react";
import {
  auth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from "./api";
import { Conversations, Messages } from "./components";
import "bootstrap/dist/css/bootstrap.min.css";
import "./App.css";

function SignInForm() {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [isRegister, setIsRegister] = React.useState(false);
  const [error, setError] = React.useState("");

  const handleSubmit = async event => {
    event.preventDefault();
    setError("");
    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setError(err.message || "Authentication failed");
    }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 420 }}>
      <div className="card shadow-sm">
        <div className="card-body">
          <h4 className="card-title mb-3">
            {isRegister ? "Create Account" : "Sign In"}
          </h4>
          {error && <div className="alert alert-danger">{error}</div>}
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="email" className="form-label">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="form-control"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="password" className="form-label">
                Password
              </label>
              <input
                id="password"
                type="password"
                className="form-control"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary w-100">
              {isRegister ? "Sign Up" : "Sign In"}
            </button>
          </form>
          <button
            type="button"
            className="btn btn-link w-100 mt-2"
            onClick={() => setIsRegister(prev => !prev)}
          >
            {isRegister
              ? "Already have an account? Sign in"
              : "Need an account? Sign up"}
          </button>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [signedIn, setSignedIn] = React.useState(false);
  const [conversation, setConversation] = React.useState(null);

  React.useEffect(
    () =>
      onAuthStateChanged(auth, user =>
        user ? setSignedIn(true) : setSignedIn(false)
      ),
    []
  );

  return signedIn ? (
    <div className="container">
      <div className="messaging">
        <div className="inbox_msg">
          <Conversations
            selectConversation={selected => setConversation(selected)}
            currentConversation={conversation}
          />
          {conversation && <Messages conversation={conversation} />}
        </div>
      </div>
    </div>
  ) : (
    <SignInForm />
  );
}

export default App;
