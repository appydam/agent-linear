#!/usr/bin/env node
import { Command } from 'commander';
import { success, fail, list, wrap } from './output.js';
import * as linear from './linear.js';

const program = new Command();

program
  .name('agent-linear')
  .description('Agent-native CLI for Linear operations')
  .version('1.0.0');

// Issues commands
const issues = program.command('issues').description('Manage issues');

issues
  .command('list')
  .description('List issues')
  .option('-t, --team <key>', 'Filter by team key (e.g., ENG)')
  .option('-s, --state <name>', 'Filter by state (e.g., "In Progress")')
  .option('-l, --limit <n>', 'Max results', '20')
  .action(async (opts) => {
    const items = await wrap(
      () => linear.listIssues({
        team: opts.team,
        state: opts.state,
        limit: parseInt(opts.limit),
      }),
      'Check LINEAR_API_KEY is set'
    );
    list(items);
  });

issues
  .command('get <identifier>')
  .description('Get issue details (e.g., ENG-123)')
  .action(async (identifier) => {
    const issue = await wrap(
      () => linear.getIssue(identifier),
      'Use "agent-linear issues list" to see issue identifiers'
    );
    success(issue);
  });

issues
  .command('create')
  .description('Create a new issue')
  .requiredOption('--title <title>', 'Issue title')
  .requiredOption('--team <id>', 'Team ID (use "agent-linear teams list" to get IDs)')
  .option('--description <text>', 'Issue description')
  .option('--priority <n>', 'Priority (0=none, 1=urgent, 2=high, 3=medium, 4=low)')
  .action(async (opts) => {
    const issue = await wrap(
      () => linear.createIssue({
        title: opts.title,
        teamId: opts.team,
        description: opts.description,
        priority: opts.priority ? parseInt(opts.priority) : undefined,
      }),
      'Check team ID with "agent-linear teams list"'
    );
    success(issue, `Created ${issue.identifier}. View at ${issue.url}`);
  });

issues
  .command('update <id>')
  .description('Update an issue')
  .option('--state <id>', 'New state ID (use "agent-linear states <team>" to get IDs)')
  .option('--priority <n>', 'New priority (0-4)')
  .action(async (id, opts) => {
    if (!opts.state && opts.priority === undefined) {
      fail('No updates specified', 'Provide --state or --priority');
    }
    const issue = await wrap(
      () => linear.updateIssue(id, {
        stateId: opts.state,
        priority: opts.priority ? parseInt(opts.priority) : undefined,
      }),
      'Check issue ID and state ID are valid'
    );
    success(issue);
  });

// Teams command
program
  .command('teams')
  .description('List teams')
  .action(async () => {
    const teams = await wrap(
      () => linear.listTeams(),
      'Check LINEAR_API_KEY is set'
    );
    list(teams);
  });

// States command
program
  .command('states <team>')
  .description('List workflow states for a team')
  .action(async (team) => {
    const states = await wrap(
      () => linear.listStates(team),
      'Use "agent-linear teams" to see team keys'
    );
    list(states, 'Use state IDs with "agent-linear issues update --state <id>"');
  });

program.parse();
