export interface VirtualFile {
  name: string;
  hidden?: boolean;
  content: string;
  clue?: { id: string; code: string; label: string };
}

export interface HostConfig {
  id: 'apt_pc' | 'str_kiosk' | 'off_terminal' | 'srv_console';
  promptHost: string;
  welcomeLines: string[];
  availableCommands: string[];
  files: VirtualFile[];
  puzzleId: string;
}

export const HOSTS: Record<HostConfig['id'], HostConfig> = {
  apt_pc: {
    id: 'apt_pc',
    promptHost: 'elliot@localhost',
    welcomeLines: [
      'SESSION RESUMED — LAST LOGIN: 02:11:04 UTC',
      'MESSAGE: You need to remember what you did.',
      'Type "help" for available commands.',
    ],
    availableCommands: ['help', 'ls', 'ls -a', 'cat <file>', 'grep <term> <file>', 'decode <file> --key <pin>', 'clear', 'hint', 'exit'],
    puzzleId: 'puzzle_apt_login',
    files: [
      {
        name: 'auth.log',
        content: [
          '01:58:12 local-tty session closed (uid=1000)',
          '02:04:41 cron[812] clock-check ok',
          '02:11:04 sshd[904] Accepted local token for elliot',
          '02:11:19 shell: staged trace_01.b64 -> ~/.hidden',
          '02:14:00 wake-event triggered on display :0',
        ].join('\n'),
      },
      {
        name: 'README.txt',
        content: [
          'If you are reading this, stop looking at the clock.',
          'Check hidden dotfiles. Use the tank ID to decode the trace.',
        ].join('\n'),
      },
      {
        name: '.last_login',
        hidden: true,
        content: [
          'USER: elliot',
          'TIME: 02:11:04 (03 min before wall clock)',
          'NEXT: decode trace_01.b64 --key <TANK-ID>',
          'SOURCE: .hidden directory check complete',
        ].join('\n'),
      },
      {
        name: '.hidden',
        hidden: true,
        content: [
          'INDEX: /home/elliot/.hidden/',
          '  -> trace_01.b64  [LOCKED: 4-digit numeric key required]',
          '  Note: Qwerty never forgets.',
        ].join('\n'),
      },
      {
        name: 'trace_01.b64',
        hidden: false,
        content: 'T1JJR0lOOiBNRVJDRVItU1QgLyBLSU9TSy0wNwpSRUY6IGNvcnJpZG9yLWIubG9jYWwKTVNHOiBEb24ndCB0cnVzdCB0aGUgZ2FwIGJldHdlZW4gMDI6MTEgYW5kIDAyOjE0Lg==',
      },
    ],
  },

  str_kiosk: {
    id: 'str_kiosk',
    promptHost: 'kiosk-07@mercer',
    welcomeLines: [
      'MERCER ST UTILITY RELAY — KIOSK-07',
      'Service door status: LOCKED (Token Required)',
      'Type "help" for available commands.',
    ],
    availableCommands: ['help', 'ls', 'cat <file>', 'connect <host> --pin <6digits> --suffix <2digits>', 'clear', 'hint', 'exit'],
    puzzleId: 'puzzle_str_access',
    files: [
      {
        name: 'kiosk_help.txt',
        content: [
          'Remote door bridge syntax:',
          '  connect corridor-b.local --pin <RELAY> --suffix <TAIL>',
          'Relay jumper sequence is stenciled in the side alley.',
          'Key tail digits appear near the storefront glass.',
        ].join('\n'),
      },
      {
        name: 'status.log',
        content: [
          'LINK: standby',
          'DOOR_ID: office-rear-vestibule',
          'LAST_TOKEN: expired (02:11)',
        ].join('\n'),
      },
    ],
  },

  off_terminal: {
    id: 'off_terminal',
    promptHost: 'ws-07-04@corp',
    welcomeLines: [
      'WORKSTATION WS-07-04 — FLOOR 07',
      'Sublevel B2 stairwell gate: SEALED',
      'Type "help" for available commands.',
    ],
    availableCommands: ['help', 'ls', 'cat <file>', 'ssh <user>@<host>', 'override --gate <id> --code <pin>', 'clear', 'hint', 'exit'],
    puzzleId: 'puzzle_off_pivot',
    files: [
      {
        name: 'incident_report.txt',
        content: [
          'FLOOR 07 — NIGHT INCIDENT LOG',
          '02:47 — Terminal WS-07-04 locked during B2 sync.',
          'Emergency override requires active SSH session to srv-gate.',
          'Passcode rotation: reverse(HHMM) of frozen clock.',
        ].join('\n'),
      },
      {
        name: 'audit.log',
        content: [
          '02:11:08 gate-b2 opened remotely',
          '02:13:52 alias login flagged (see break alcove slip)',
          '02:47:00 clock frozen pending manual override',
        ].join('\n'),
      },
    ],
  },

  srv_console: {
    id: 'srv_console',
    promptHost: 'root@b2-console',
    welcomeLines: [
      'SUBLEVEL B2 — CENTRAL RECONCILIATION CONSOLE',
      'Type "help" for available commands.',
    ],
    availableCommands: ['help', 'ls', 'ls /sessions', 'cat <file>', 'trace --sync <t1> <t2>', 'whoami', 'clear', 'hint', 'exit'],
    puzzleId: 'puzzle_srv_trace',
    files: [
      {
        name: 'session_diff.log',
        content: [
          '--- NODE-01 (02:11:04)',
          '+++ NODE-02 (02:14:00)',
          '@@ keystroke cadence match: 98.7% @@',
          ' - origin: local keyboard (no remote IP)',
          ' - command history matches user habits',
          ' + memory_buffer: [TRUNCATED]',
          'STATUS: Run "trace --sync 02:11 02:14" to align logs.',
        ].join('\n'),
      },
      {
        name: 'sessions',
        content: [
          '/sessions/',
          '  session_0211.raw',
          '  session_0214.raw',
          '  session_diff.log',
        ].join('\n'),
      },
      {
        name: 'session_0211.raw',
        content: 'EVENT: local login accepted. Display powered on. Prompt queued.',
      },
      {
        name: 'session_0214.raw',
        content: 'EVENT: wake timestamp recorded. User reports zero memory of 02:11.',
      },
    ],
  },
};

export interface PuzzleHints {
  tiers: [string, string, string];
}

export const PUZZLE_HINTS: Record<string, PuzzleHints> = {
  puzzle_apt_login: {
    tiers: [
      'Inspect the glowing desk sticky note and Qwerty’s aquarium tag before using the PC.',
      'Inside the PC terminal, try "ls -a" and "cat .last_login", then decode trace_01.b64 with Qwerty’s 4-digit tank ID.',
      'Run: decode trace_01.b64 --key 0419',
    ],
  },
  puzzle_str_access: {
    tiers: [
      'Check the side alley brick wall, the trash bin dead-drop receipt, and the dark storefront window.',
      'Combine host "corridor-b.local", the alley relay digits, and the storefront sticker tail at the amber kiosk.',
      'Run: connect corridor-b.local --pin 072311 --suffix 92',
    ],
  },
  puzzle_off_pivot: {
    tiers: [
      'Inspect the reception badge, the memo beside the frozen clock (02:47), and the aquarium in the corner break alcove.',
      'Connect via SSH using the alias from the break alcove slip, then override gate "b2" with the reversed clock digits.',
      'Run: ssh e_shadow@srv-gate  then  override --gate b2 --code 7420',
    ],
  },
  puzzle_srv_trace: {
    tiers: [
      'Switch both Rack A (02:11) and Rack B (02:14) to green before running the final reconciliation on the central console.',
      'On the console, check "ls /sessions", read "cat session_diff.log", run "trace --sync 02:11 02:14", then run "whoami".',
      'Run: trace --sync 02:11 02:14  then  whoami  then confirm with Y',
    ],
  },
};
