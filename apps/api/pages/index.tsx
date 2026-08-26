export default function Home() {
  return (
    <div style={{ padding: 40, fontFamily: "system-ui" }}>
      <h1>Mathflow API</h1>
      <p>Server is running. Available endpoints:</p>
      <ul>
        <li><code>GET /api/conversations?user_ip=xxx</code></li>
        <li><code>POST /api/conversations</code></li>
        <li><code>GET /api/conversations/:id?user_ip=xxx</code></li>
        <li><code>DELETE /api/conversations/:id?user_ip=xxx</code></li>
        <li><code>POST /api/chat</code> (SSE streaming)</li>
        <li><code>POST /api/push-token</code></li>
        <li><code>POST /api/generate-title</code> (conversation_id + user_ip)</li>
      </ul>
    </div>
  );
}
