# AI Chatbot Setup Guide

## Overview

The AI Chatbot is a floating chat widget that appears in workspace views, allowing users to interact with three different AI agents:

- **Workflow Agent**: Helps with backlog items, tasks, and workflow management
- **Scrum Master Agent**: Assists with sprint planning, meetings, and scrum ceremonies
- **Administration Agent**: Handles user management and workspace administration

## Prerequisites

Before using the chatbot, ensure the following services are running:

1. **Backend Server (apcs_server)**: Running on port 3000

   ```bash
   cd apcs_server
   npm run dev
   ```

2. **Agent System (apcs_agent_system)**: Running on port 8000

   ```bash
   cd apcs_agent_system
   # Follow the agent system startup instructions
   ```

3. **Frontend (MicroHack)**: Running on default Next.js port
   ```bash
   cd MicroHack
   pnpm dev
   ```

## Configuration

### Environment Variables

Create a `.env.local` file in the MicroHack directory with the following variables:

```env
# Backend API URL (apcs_server)
NEXT_PUBLIC_API_URL=http://localhost:3000/api

# Agent System API URL (apcs_agent_system)
NEXT_PUBLIC_AGENT_API_URL=http://localhost:8000
```

You can copy from the example file:

```bash
cp .env.local.example .env.local
```

## Features

### 1. Workspace Context Awareness

- The chatbot automatically knows which workspace you're in
- Session data (user, workspace, sprint) is fetched from the backend
- Each user has their own conversation per workspace

### 2. Multiple Agent Types

- Switch between agents using the dropdown in the chat header
- Each agent specializes in different areas of project management
- Agent context is preserved in the conversation

### 3. Real-time Streaming

- Agent responses stream in real-time using Server-Sent Events (SSE)
- See the response being generated token by token
- Better user experience with immediate feedback

### 4. Persistent Chat History

- Conversations are saved in browser localStorage
- Chat history persists across page refreshes
- Each workspace maintains its own conversation history
- Clear chat history with the trash icon in the header

### 5. Error Handling

- Network errors display retry options
- Agent errors show helpful error messages
- Graceful fallback if services are unavailable
- Session validation before sending messages

## Usage

### Opening the Chat

1. Navigate to any workspace detail page
2. Click the floating purple chat button in the bottom-right corner
3. The chat widget will expand to show the conversation interface

### Sending Messages

1. Type your message in the input field at the bottom
2. Press **Enter** to send (or click the send button)
3. Use **Shift+Enter** for new lines within your message
4. Wait for the agent to respond with streaming text

### Switching Agents

1. Click the agent selector dropdown in the chat header
2. Select the agent you want to talk to:
   - **Workflow Agent**: For backlog items, tasks, columns
   - **Scrum Master**: For sprints, meetings, ceremonies
   - **Admin Agent**: For users, permissions, settings
3. The chat history persists when switching agents

### Clearing Chat

1. Click the trash icon in the chat header
2. Confirm the action
3. All messages for the current workspace will be deleted

### Minimizing the Chat

- Click the minimize icon in the header to collapse the chat
- The chat button shows a badge with the message count
- Click the button again to reopen the chat

## Architecture

### Components

- **ChatWidget.tsx**: Main chat component with state management
- **ChatMessage.tsx**: Individual message display component
- **ChatInput.tsx**: Text input with auto-resize and keyboard shortcuts
- **chat.ts**: Utility functions for localStorage and message management
- **api.ts**: Extended with agent communication methods

### Data Flow

```
User → ChatWidget → API Layer → Agent System (port 8000)
                 ↓
            Session API (port 3000)
                 ↓
            localStorage (chat history)
```

### Session Management

1. When a workspace loads, the session is fetched from `/api/session`
2. Session includes: `userId`, `spaceId`, `sprintId`, `sessionId`
3. All agent requests include this session context
4. Agents use the context to provide relevant responses

## Troubleshooting

### Chat button doesn't appear

- Ensure you're on a workspace detail page (not dashboard)
- Check that the user is authenticated
- Verify the workspace data has loaded successfully

### "Missing session information" error

- Refresh the page to reload the session
- Check that the backend server is running
- Verify the session endpoint `/api/session` is accessible

### Agent not responding

- Check that the agent system is running on port 8000
- Verify `NEXT_PUBLIC_AGENT_API_URL` in `.env.local`
- Check browser console for network errors
- Ensure the agent system has the correct database connection

### Messages not persisting

- Check browser localStorage is not disabled
- Ensure cookies/storage are allowed for the domain
- Try clearing cache and reloading

### Streaming not working

- Verify SSE is supported in your browser (modern browsers)
- Check that the agent system returns proper SSE format
- Look for CORS errors in the browser console

## Development

### Adding New Features

**Adding a new agent type:**

1. Update the `AgentType` union in ChatWidget.tsx
2. Add the mapping in `AGENT_MAP`
3. Update the agent selector dropdown options

**Customizing message display:**

1. Modify ChatMessage.tsx for message appearance
2. Update chat.ts utilities for formatting
3. Adjust ChatWidget styles for layout

**Changing storage:**

1. Replace localStorage calls in chat.ts
2. Implement custom storage backend
3. Update load/save/clear functions

### Styling

The chatbot uses the existing design system:

- **Colors**: zinc palette with indigo accents
- **Rounded corners**: 2xl and 3xl border radius
- **Dark mode**: Full support with theme-aware colors
- **Animations**: Framer Motion for smooth transitions

## Testing

### Manual Testing Checklist

- [ ] Open workspace and see chat button
- [ ] Click button to expand chat
- [ ] Send a message and receive response
- [ ] Switch between all three agent types
- [ ] Verify streaming works (see text appear gradually)
- [ ] Close and reopen chat (history persists)
- [ ] Clear chat history
- [ ] Minimize and maximize chat
- [ ] Test on different screen sizes
- [ ] Test in dark mode
- [ ] Refresh page (history still there)
- [ ] Switch workspaces (different conversations)

### Agent-Specific Tests

**Workflow Agent:**

- Create a backlog item
- List current tasks
- Query about columns

**Scrum Master Agent:**

- Create a sprint
- Schedule a meeting
- Ask about sprint status

**Administration Agent:**

- List workspace members
- Query about user roles
- Ask about workspace settings

## Support

For issues or questions:

1. Check the browser console for errors
2. Verify all services are running (ports 3000, 8000)
3. Review the agent system logs for API errors
4. Check the SESSION_GUIDE.md in apcs_agent_system for session setup
