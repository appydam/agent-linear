// Linear GraphQL API client

const LINEAR_API = 'https://api.linear.app/graphql';

function getToken(): string {
  const token = process.env.LINEAR_API_KEY;
  if (!token) {
    throw new Error('LINEAR_API_KEY not set');
  }
  return token;
}

async function graphql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch(LINEAR_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': getToken(),
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`Linear API error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json() as { data?: T; errors?: Array<{ message: string }> };
  
  if (json.errors?.length) {
    throw new Error(json.errors[0].message);
  }

  return json.data as T;
}

// Compact issue shape for token efficiency
interface Issue {
  id: string;
  identifier: string;
  title: string;
  state: { name: string };
  priority: number;
  assignee?: { name: string };
  team: { key: string };
  createdAt: string;
  updatedAt: string;
}

interface IssueDetail extends Issue {
  description?: string;
  url: string;
  labels: { nodes: Array<{ name: string }> };
}

interface Team {
  id: string;
  key: string;
  name: string;
}

// List issues
export async function listIssues(opts: {
  team?: string;
  state?: string;
  limit?: number;
}): Promise<Array<{
  id: string;
  identifier: string;
  title: string;
  state: string;
  priority: number;
  assignee?: string;
  team: string;
}>> {
  const limit = opts.limit || 20;
  
  let filter = '';
  const filters: string[] = [];
  
  if (opts.team) {
    filters.push(`team: { key: { eq: "${opts.team}" } }`);
  }
  if (opts.state) {
    filters.push(`state: { name: { eqIgnoreCase: "${opts.state}" } }`);
  }
  
  if (filters.length) {
    filter = `filter: { ${filters.join(', ')} }`;
  }

  const query = `
    query ListIssues {
      issues(first: ${limit}, ${filter}) {
        nodes {
          id
          identifier
          title
          state { name }
          priority
          assignee { name }
          team { key }
          createdAt
          updatedAt
        }
      }
    }
  `;

  const data = await graphql<{ issues: { nodes: Issue[] } }>(query);
  
  return data.issues.nodes.map(i => ({
    id: i.id,
    identifier: i.identifier,
    title: i.title,
    state: i.state.name,
    priority: i.priority,
    assignee: i.assignee?.name,
    team: i.team.key,
  }));
}

// Get single issue
export async function getIssue(identifier: string): Promise<{
  id: string;
  identifier: string;
  title: string;
  description?: string;
  state: string;
  priority: number;
  assignee?: string;
  team: string;
  labels: string[];
  url: string;
  createdAt: string;
  updatedAt: string;
}> {
  const query = `
    query GetIssue($identifier: String!) {
      issue(id: $identifier) {
        id
        identifier
        title
        description
        state { name }
        priority
        assignee { name }
        team { key }
        labels { nodes { name } }
        url
        createdAt
        updatedAt
      }
    }
  `;

  const data = await graphql<{ issue: IssueDetail }>( query, { identifier });
  const i = data.issue;
  
  if (!i) {
    throw new Error(`Issue not found: ${identifier}`);
  }

  return {
    id: i.id,
    identifier: i.identifier,
    title: i.title,
    description: i.description,
    state: i.state.name,
    priority: i.priority,
    assignee: i.assignee?.name,
    team: i.team.key,
    labels: i.labels.nodes.map(l => l.name),
    url: i.url,
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
  };
}

// Create issue
export async function createIssue(opts: {
  title: string;
  description?: string;
  teamId: string;
  priority?: number;
}): Promise<{
  id: string;
  identifier: string;
  title: string;
  url: string;
}> {
  const query = `
    mutation CreateIssue($input: IssueCreateInput!) {
      issueCreate(input: $input) {
        success
        issue {
          id
          identifier
          title
          url
        }
      }
    }
  `;

  const input: Record<string, unknown> = {
    title: opts.title,
    teamId: opts.teamId,
  };
  
  if (opts.description) input.description = opts.description;
  if (opts.priority !== undefined) input.priority = opts.priority;

  const data = await graphql<{ 
    issueCreate: { 
      success: boolean; 
      issue: { id: string; identifier: string; title: string; url: string } 
    } 
  }>(query, { input });

  if (!data.issueCreate.success) {
    throw new Error('Failed to create issue');
  }

  return data.issueCreate.issue;
}

// Update issue state
export async function updateIssue(
  id: string,
  opts: { stateId?: string; priority?: number }
): Promise<{
  id: string;
  identifier: string;
  title: string;
  state: string;
}> {
  const query = `
    mutation UpdateIssue($id: String!, $input: IssueUpdateInput!) {
      issueUpdate(id: $id, input: $input) {
        success
        issue {
          id
          identifier
          title
          state { name }
        }
      }
    }
  `;

  const input: Record<string, unknown> = {};
  if (opts.stateId) input.stateId = opts.stateId;
  if (opts.priority !== undefined) input.priority = opts.priority;

  const data = await graphql<{
    issueUpdate: {
      success: boolean;
      issue: { id: string; identifier: string; title: string; state: { name: string } }
    }
  }>(query, { id, input });

  if (!data.issueUpdate.success) {
    throw new Error('Failed to update issue');
  }

  return {
    id: data.issueUpdate.issue.id,
    identifier: data.issueUpdate.issue.identifier,
    title: data.issueUpdate.issue.title,
    state: data.issueUpdate.issue.state.name,
  };
}

// List teams
export async function listTeams(): Promise<Array<{
  id: string;
  key: string;
  name: string;
}>> {
  const query = `
    query ListTeams {
      teams {
        nodes {
          id
          key
          name
        }
      }
    }
  `;

  const data = await graphql<{ teams: { nodes: Team[] } }>(query);
  return data.teams.nodes;
}

// List workflow states for a team
export async function listStates(teamKey: string): Promise<Array<{
  id: string;
  name: string;
  type: string;
}>> {
  const query = `
    query ListStates($teamKey: String!) {
      team(id: $teamKey) {
        states {
          nodes {
            id
            name
            type
          }
        }
      }
    }
  `;

  // Try by key first
  try {
    const data = await graphql<{ team: { states: { nodes: Array<{ id: string; name: string; type: string }> } } }>(
      query, 
      { teamKey }
    );
    return data.team.states.nodes;
  } catch {
    // Might need to lookup team ID first
    const teams = await listTeams();
    const team = teams.find(t => t.key.toLowerCase() === teamKey.toLowerCase());
    if (!team) throw new Error(`Team not found: ${teamKey}`);
    
    const data = await graphql<{ team: { states: { nodes: Array<{ id: string; name: string; type: string }> } } }>(
      query,
      { teamKey: team.id }
    );
    return data.team.states.nodes;
  }
}
