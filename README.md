# agent-linear

Agent-native CLI for Linear operations with token-efficient JSON output.

## Installation

```bash
npm install -g agent-linear
# or
npx agent-linear
```

## Setup

```bash
export LINEAR_API_KEY=lin_api_xxxxx
```

Get your API key from Linear Settings → API → Personal API keys.

## Output Format

All commands return JSON with consistent structure:

```typescript
{
  ok: boolean;      // Success indicator
  data?: T;         // Response payload
  error?: string;   // Error message
  hint?: string;    // Recovery guidance
}
```

## Commands

### List Teams

```bash
agent-linear teams
```

Returns:
```json
{"ok":true,"data":{"items":[{"id":"xxx","key":"ENG","name":"Engineering"}],"count":1}}
```

### List Issues

```bash
# All issues
agent-linear issues list

# Filter by team
agent-linear issues list --team ENG

# Filter by state
agent-linear issues list --state "In Progress"

# Combine filters
agent-linear issues list --team ENG --state "In Progress" --limit 10
```

Returns:
```json
{"ok":true,"data":{"items":[{"id":"xxx","identifier":"ENG-123","title":"Fix bug","state":"In Progress","priority":2,"team":"ENG"}],"count":1}}
```

### Get Issue

```bash
agent-linear issues get ENG-123
```

Returns full issue details including description, labels, and URL.

### Create Issue

```bash
agent-linear issues create \
  --title "New feature request" \
  --team <team-id> \
  --description "Details here" \
  --priority 3
```

Priority values:
- 0 = No priority
- 1 = Urgent
- 2 = High
- 3 = Medium
- 4 = Low

### Update Issue

```bash
# Change state
agent-linear issues update <issue-id> --state <state-id>

# Change priority
agent-linear issues update <issue-id> --priority 2
```

### List Workflow States

```bash
agent-linear states ENG
```

Returns state IDs needed for updating issues.

## Agent Integration

```typescript
const result = JSON.parse(execSync('agent-linear issues list --team ENG').toString());
if (result.ok) {
  console.log(`Found ${result.data.count} issues`);
  result.data.items.forEach(issue => {
    console.log(`${issue.identifier}: ${issue.title} [${issue.state}]`);
  });
} else {
  console.error(result.error);
  console.log('Hint:', result.hint);
}
```

## Error Handling

Errors include hints for recovery:

```json
{"ok":false,"error":"LINEAR_API_KEY not set","hint":"Check LINEAR_API_KEY is set"}
```

## License

MIT
