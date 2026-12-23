import { useEffect, useMemo, useRef, useState } from "react";

const POSTS_KEY = "photoshare-posts";
const USER_KEY = "photoshare-user";

const gradient = (a, b) =>
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><rect width='600' height='600' fill='url(#g)'/></svg>`
  );

const SEED = [
  {
    id: 1,
    user: "aarav",
    image: gradient("#f97316", "#db2777"),
    caption: "Sunset colours today",
    likes: ["riya"],
    comments: [{ id: 11, user: "riya", text: "Love this!" }],
    createdAt: Date.now() - 1000 * 60 * 60 * 5,
  },
  {
    id: 2,
    user: "riya",
    image: gradient("#06b6d4", "#4f46e5"),
    caption: "Cool blues",
    likes: [],
    comments: [],
    createdAt: Date.now() - 1000 * 60 * 60 * 26,
  },
];

const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const timeAgo = (ts) => {
  const mins = Math.floor((Date.now() - ts) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

const resizeImage = (file, maxSize = 800) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

function Avatar({ name, size = 36 }) {
  const hue = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % 360;
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.45,
        background: `hsl(${hue} 65% 50%)`,
      }}
    >
      {name[0]?.toUpperCase()}
    </span>
  );
}

function Login({ onLogin }) {
  const [name, setName] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const clean = name.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (clean) onLogin(clean);
  };
  return (
    <div className="login">
      <form onSubmit={submit}>
        <h1>PhotoShare</h1>
        <p>Pick a username to start sharing photos.</p>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="username"
          maxLength={20}
        />
        <button type="submit">Continue</button>
      </form>
    </div>
  );
}

function PostCard({ post, me, onLike, onComment, onDelete }) {
  const [text, setText] = useState("");
  const liked = post.likes.includes(me);

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onComment(post.id, text.trim());
    setText("");
  };

  return (
    <article className="post">
      <div className="post-head">
        <Avatar name={post.user} />
        <strong>{post.user}</strong>
        <span className="time">{timeAgo(post.createdAt)}</span>
        {post.user === me && (
          <button
            className="link danger"
            onClick={() => onDelete(post.id)}
            aria-label="Delete post"
          >
            Delete
          </button>
        )}
      </div>
      <img
        className="post-img"
        src={post.image}
        alt={post.caption || "Post"}
        onDoubleClick={() => !liked && onLike(post.id)}
      />
      <div className="post-body">
        <button
          className={`like ${liked ? "on" : ""}`}
          onClick={() => onLike(post.id)}
          aria-pressed={liked}
        >
          {liked ? "♥" : "♡"} {post.likes.length}
        </button>
        {post.caption && (
          <p>
            <strong>{post.user}</strong> {post.caption}
          </p>
        )}
        <ul className="comments">
          {post.comments.map((c) => (
            <li key={c.id}>
              <strong>{c.user}</strong> {c.text}
            </li>
          ))}
        </ul>
        <form className="comment-form" onSubmit={submit}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Add a comment..."
          />
          <button className="link" type="submit" disabled={!text.trim()}>
            Post
          </button>
        </form>
      </div>
    </article>
  );
}

export default function App() {
  const [me, setMe] = useState(() => load(USER_KEY, ""));
  const [posts, setPosts] = useState(() => load(POSTS_KEY, SEED));
  const [tab, setTab] = useState("feed");
  const [caption, setCaption] = useState("");
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(POSTS_KEY, JSON.stringify(posts));
    } catch {
      setError("Storage is full. Delete some posts to add new ones.");
    }
  }, [posts]);

  const sorted = useMemo(
    () => [...posts].sort((a, b) => b.createdAt - a.createdAt),
    [posts]
  );
  const mine = sorted.filter((p) => p.user === me);
  const people = [...new Set(sorted.map((p) => p.user))];

  const login = (name) => {
    localStorage.setItem(USER_KEY, JSON.stringify(name));
    setMe(name);
  };

  const logout = () => {
    localStorage.removeItem(USER_KEY);
    setMe("");
  };

  const pickFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("Please choose an image file.");
    try {
      setError("");
      setPreview(await resizeImage(file));
    } catch {
      setError("Could not read that image.");
    }
  };

  const share = (e) => {
    e.preventDefault();
    if (!preview) return setError("Choose a photo first.");
    setPosts((prev) => [
      {
        id: Date.now(),
        user: me,
        image: preview,
        caption: caption.trim(),
        likes: [],
        comments: [],
        createdAt: Date.now(),
      },
      ...prev,
    ]);
    setPreview("");
    setCaption("");
    setError("");
    if (fileRef.current) fileRef.current.value = "";
    setTab("feed");
  };

  const like = (id) =>
    setPosts((prev) =>
      prev.map((p) =>
        p.id !== id
          ? p
          : {
              ...p,
              likes: p.likes.includes(me)
                ? p.likes.filter((u) => u !== me)
                : [...p.likes, me],
            }
      )
    );

  const comment = (id, text) =>
    setPosts((prev) =>
      prev.map((p) =>
        p.id !== id
          ? p
          : {
              ...p,
              comments: [...p.comments, { id: Date.now(), user: me, text }],
            }
      )
    );

  const remove = (id) => setPosts((prev) => prev.filter((p) => p.id !== id));

  if (!me) return <Login onLogin={login} />;

  return (
    <div className="shell">
      <header className="top">
        <h1>PhotoShare</h1>
        <nav>
          <button className={tab === "feed" ? "active" : ""} onClick={() => setTab("feed")}>
            Feed
          </button>
          <button className={tab === "new" ? "active" : ""} onClick={() => setTab("new")}>
            New post
          </button>
          <button
            className={tab === "profile" ? "active" : ""}
            onClick={() => setTab("profile")}
          >
            Profile
          </button>
        </nav>
      </header>

      {error && <p className="error">{error}</p>}

      {tab === "feed" && (
        <main>
          <div className="people">
            {people.map((p) => (
              <div key={p} className="person">
                <Avatar name={p} size={54} />
                <small>{p === me ? "you" : p}</small>
              </div>
            ))}
          </div>
          {sorted.length === 0 && <p className="muted">No posts yet. Share your first photo!</p>}
          {sorted.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              me={me}
              onLike={like}
              onComment={comment}
              onDelete={remove}
            />
          ))}
        </main>
      )}

      {tab === "new" && (
        <main>
          <form className="new" onSubmit={share}>
            <h2>Share a photo</h2>
            <input ref={fileRef} type="file" accept="image/*" onChange={pickFile} />
            {preview && <img className="preview" src={preview} alt="Preview" />}
            <textarea
              rows={3}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a caption..."
              maxLength={300}
            />
            <button type="submit">Share</button>
          </form>
        </main>
      )}

      {tab === "profile" && (
        <main>
          <div className="profile-head">
            <Avatar name={me} size={80} />
            <div>
              <h2>{me}</h2>
              <p className="muted">
                {mine.length} posts ·{" "}
                {mine.reduce((s, p) => s + p.likes.length, 0)} likes
              </p>
              <button className="ghost" onClick={logout}>
                Switch user
              </button>
            </div>
          </div>
          {mine.length === 0 ? (
            <p className="muted">You have not posted anything yet.</p>
          ) : (
            <div className="grid">
              {mine.map((p) => (
                <img key={p.id} src={p.image} alt={p.caption || "Post"} />
              ))}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
