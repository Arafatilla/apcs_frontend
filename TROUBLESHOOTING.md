# Chatbot Troubleshooting Guide

## Common Issues

### 1. "Cannot GET /api/session" Error

**Cause**: The backend server hasn't loaded the session routes yet or needs a restart.

**Solution**:

```bash
# In the apcs_server terminal, restart the server:
# Press Ctrl+C to stop
# Then run:
pnpm dev
```

Or simply touch a file to trigger tsx watch reload:

```bash
cd apcs_server
touch server.ts
```

**Verification**:

```bash
curl http://localhost:3000/api/session
# Should return: {"success":false,"message":"No token provided"}
```

### 2. Chat Button Not Appearing

**Checklist**:

- ✅ You're on a workspace detail page (not the dashboard)
- ✅ You're logged in (check if other workspace features work)
- ✅ Backend server is running on port 3000
- ✅ Frontend is running on port 3001

**Check Browser Console**:

- Open DevTools (F12)
- Look for React component errors
- Check if ChatWidget is being rendered

### 3. Chat Not Sending Messages

**Causes**:

- Agent system (port 8000) not running
- Network errors
- Missing environment variables

**Solution**:

1. **Check agent system is running**:

```bash
curl http://localhost:8000/health
# Should return agent system health check
```

2. **Verify environment variables** in `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_AGENT_API_URL=http://localhost:8000
```

3. **Restart Next.js**:

```bash
# In MicroHack terminal:
# Press Ctrl+C
pnpm dev
```

### 4. Session Context Missing

**Symptoms**: Chatbot works but doesn't know about current workspace

**Solution**: The session is created automatically when you view a workspace. If it's not working:

1. **Hard refresh the browser**: `Ctrl+Shift+R` (or `Cmd+Shift+R` on Mac)
2. **Clear browser cache** for localhost
3. **Check backend logs** in the apcs_server terminal

### 5. Streaming Not Working

**Symptoms**: Messages appear all at once instead of streaming

**Causes**:

- Agent system not configured for SSE
- Browser doesn't support streaming
- Network proxy interfering

**Solution**:

- Check browser console for errors
- Try a different browser (Chrome/Firefox/Edge)
- Verify agent system returns proper SSE format

## Quick Restart Everything

If multiple things seem broken, restart all services:

```bash
# Terminal 1 - Backend (apcs_server)
cd apcs_server
# Ctrl+C to stop
pnpm dev

# Terminal 2 - Frontend (MicroHack)
cd MicroHack
# Ctrl+C to stop
pnpm dev

# Terminal 3 - Agent System (apcs_agent_system)
cd apcs_agent_system
# Follow your agent system startup instructions
```

## Environment Check

Run these commands to verify everything is set up:

```bash
# 1. Check backend
curl http://localhost:3000/health
# Expected: {"status":"success",...}

# 2. Check session endpoint
curl http://localhost:3000/api/session
# Expected: {"success":false,"message":"No token provided"}

# 3. Check agent system
curl http://localhost:8000/health
# Expected: Agent system health response

# 4. Check frontend
curl http://localhost:3001
# Expected: HTML response (Next.js app)
```

## Browser DevTools Debugging

### Check Network Tab

1. Open DevTools → Network tab
2. Navigate to a workspace
3. Look for request to `/api/session`
4. Check if it returns JSON or HTML

### Check Console Tab

1. Open DevTools → Console
2. Look for errors in red
3. Check for "Non-JSON response" errors
4. Verify ChatWidget logs

### Check localStorage

1. Open DevTools → Application → Local Storage
2. Check for `accessToken` (should exist if logged in)
3. Check for `chat_history_*` keys (chat history)

## Still Having Issues?

1. **Check all three services are running**:

   - apcs_server (port 3000)
   - MicroHack (port 3001)
   - apcs_agent_system (port 8000)

2. **Clear everything and restart**:

   ```bash
   # Stop all services
   # Clear browser cache and localStorage
   # Restart services in order: backend → agent system → frontend
   ```

3. **Check the logs**:

   - Backend terminal for API errors
   - Frontend terminal for build/compile errors
   - Browser console for runtime errors

4. **Verify database** (if using Prisma):
   ```bash
   cd apcs_server
   pnpm prisma studio
   # Check if tables exist: sessions, users, spaces
   ```

## Success Indicators

✅ Everything working:

- Workspace page loads without errors
- Purple chat button visible in bottom-right
- Clicking button opens chat interface
- Can select different agents from dropdown
- Messages send and get streaming responses
- Chat history persists after page refresh
