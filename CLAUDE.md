# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Specify-based project using the **Speckit** workflow system for structured, AI-driven feature development. The project follows a specification-first approach where features are defined, planned, broken into tasks, and implemented following a standardized workflow.

## Core Workflow

Features follow this lifecycle:

1. **Specify** (`/speckit.specify`) - Create feature specification from natural language description
2. **Plan** (`/speckit.plan`) - Generate implementation plan with technical context and research
3. **Tasks** (`/speckit.tasks`) - Break down plan into actionable, dependency-ordered tasks
4. **Implement** (`/speckit.implement`) - Execute tasks to build the feature

Optional commands:
- `/speckit.clarify` - Resolve underspecified areas in the spec with targeted questions
- `/speckit.analyze` - Cross-artifact consistency and quality analysis
- `/speckit.constitution` - Define/update project principles and constraints
- `/speckit.taskstoissues` - Convert tasks to GitHub issues

## Feature Development Commands

### Creating a New Feature

```bash
# The /speckit.specify command handles feature creation internally
# You provide a natural language description and it:
# 1. Generates a branch name (###-feature-name format)
# 2. Creates the branch and specs directory
# 3. Writes the initial specification
```

Use: `/speckit.specify <feature description>`

Example: `/speckit.specify Add user authentication with OAuth2 support`

### Feature Branch Structure

Each feature gets:
- A numbered branch: `001-feature-name`, `002-another-feature`, etc.
- A specs directory: `specs/001-feature-name/`

The branch number is auto-incremented globally across all branches and spec directories.

### Specification Workflow

After creating a feature with `/speckit.specify`:

1. The command creates `specs/###-feature-name/spec.md` with:
   - User scenarios and testing requirements
   - Functional requirements (FR-001, FR-002, etc.)
   - Success criteria (measurable, technology-agnostic outcomes)
   - Edge cases and constraints

2. Specifications must be:
   - **Technology-agnostic** - No mention of languages, frameworks, or tools
   - **User-focused** - Describe WHAT and WHY, not HOW
   - **Testable** - Each requirement must have clear acceptance criteria
   - **Prioritized** - User stories ranked by importance (P1, P2, P3)

3. Use `/speckit.clarify` if the spec has unclear areas (marked with `[NEEDS CLARIFICATION]`)

### Planning Phase

Use `/speckit.plan` after the spec is complete. This generates:

- `specs/###-feature-name/plan.md` - Implementation plan
- `specs/###-feature-name/research.md` - Technical research (Phase 0)
- `specs/###-feature-name/data-model.md` - Data models (Phase 1)
- `specs/###-feature-name/quickstart.md` - Getting started guide (Phase 1)
- `specs/###-feature-name/contracts/` - API/interface contracts (Phase 1)

The plan includes:
- Technical context (language, dependencies, platform, constraints)
- Constitution compliance checks
- Project structure decisions
- Complexity justifications

### Task Generation

Use `/speckit.tasks` after planning. This creates:

- `specs/###-feature-name/tasks.md` - Actionable, dependency-ordered task list

Tasks are:
- Numbered and dependency-aware
- Broken down for implementation
- Mapped to specific files and components

### Implementation

Use `/speckit.implement` to execute the task list. The command:
- Processes tasks in dependency order
- Executes each task according to the plan
- Updates task status as work progresses

## Project Structure

```text
demokrati-os/
├── .specify/                    # Specify workflow system
│   ├── memory/                  # Project constitution
│   │   └── constitution.md      # Core principles and constraints
│   ├── scripts/                 # Workflow automation scripts
│   │   └── bash/
│   │       ├── create-new-feature.sh    # Feature branch creation
│   │       ├── check-prerequisites.sh   # Validation checks
│   │       └── update-agent-context.sh  # Context management
│   └── templates/               # Document templates
│       ├── spec-template.md     # Feature specification template
│       ├── plan-template.md     # Implementation plan template
│       ├── tasks-template.md    # Task list template
│       ├── checklist-template.md # Quality checklist template
│       └── constitution-template.md # Constitution template
├── specs/                       # Feature specifications (created by workflow)
│   └── ###-feature-name/        # Auto-numbered feature directories
│       ├── spec.md              # Feature specification
│       ├── plan.md              # Implementation plan
│       ├── tasks.md             # Task breakdown
│       ├── research.md          # Technical research
│       ├── data-model.md        # Data models
│       ├── quickstart.md        # Getting started guide
│       ├── contracts/           # API/interface contracts
│       └── checklists/          # Quality validation checklists
└── [source code directories will be created during implementation]
```

## Constitution and Principles

The project constitution (`.specify/memory/constitution.md`) defines the foundational principles and quality standards for all development work.

### Core Principles (v1.0.0)

1. **Code Quality Standards** - Maintainable, readable, robust code with mandatory error handling and security by default
2. **Test-First Development (NON-NEGOTIABLE)** - Strict TDD with Red-Green-Refactor cycle
3. **User Experience Consistency** - Predictable, accessible, WCAG 2.1 AA compliant interfaces
4. **Performance Requirements** - Defined benchmarks for web, API, database, and client performance

### Quality Gates

All features must pass pre-merge checklists covering:
- Constitution compliance verification
- All tests passing (unit, integration, contract)
- Code review approval
- Security vulnerability scanning
- Performance benchmarks
- Accessibility validation
- Documentation updates

### Enforcement

The constitution is checked during the planning phase (`/speckit.plan`). Any violations must be justified in the plan's Complexity Tracking section. Constitution principles supersede all other development practices.

Use `/speckit.constitution` to update the constitution.

## Key Conventions

### Branch Naming
- Format: `###-short-name` (e.g., `001-user-auth`, `002-payment-integration`)
- Numbers are auto-incremented globally
- Short names are 2-4 words, hyphen-separated
- Script automatically filters stop words and keeps meaningful terms

### Specification Quality
- Maximum 3 `[NEEDS CLARIFICATION]` markers per spec
- All requirements must be testable and unambiguous
- Success criteria must be measurable and technology-agnostic
- User stories must be independently testable (MVP-capable)

### Feature Prioritization
- P1 = Critical, must-have functionality
- P2 = Important, high-value additions
- P3 = Nice-to-have, lower priority
- Each story should be implementable independently

## Development Workflow Tips

### Starting a New Feature
1. Run `/speckit.specify <description>` with a clear, natural language description
2. The command will create the branch and initial spec
3. Review the generated spec for clarity and completeness
4. Use `/speckit.clarify` if there are `[NEEDS CLARIFICATION]` markers
5. Proceed to `/speckit.plan` once the spec is solid

### During Planning
1. The plan command will research the codebase and determine technical approach
2. Review the generated plan's technical context section
3. Ensure constitution checks pass or violations are justified
4. Verify the project structure matches your needs

### During Implementation
1. Review tasks in `tasks.md` before starting
2. Use `/speckit.implement` to execute tasks in order
3. Tasks respect dependencies automatically
4. Each task should be completable independently

### Quality Checks
- `/speckit.analyze` performs cross-artifact consistency analysis
- Validates spec ↔ plan ↔ tasks alignment
- Identifies gaps and inconsistencies
- Run after task generation and before implementation

## Important Notes

### Speckit Skills vs. Bash Scripts
- Use the `/speckit.*` commands (skills), not the bash scripts directly
- The skills provide proper workflow orchestration and validation
- Scripts are internal implementation details

### Feature Branch Management
- Each feature lives on its own numbered branch
- The `SPECIFY_FEATURE` environment variable can override branch detection
- Main branch should be used for integration, not feature work

### No Source Code Yet
This is a freshly initialized Specify project. Source code will be created during feature implementation based on the plans generated. The project structure (src/, tests/, etc.) will be determined by the first feature's plan.

### Workflow Integration
The `.claude/commands/` directory contains the Speckit skill definitions used by Claude Code. These integrate the Specify workflow directly into the AI-assisted development process.

## Active Technologies
- TypeScript 5.x (strict mode) + TanStack Start (React, TanStack Router), Visx (data visualization), Framer Motion (animations), Tailwind CSS 4 (styling) (001-danish-society-insights)
- File-based content (JSON data files + MDX narratives in repository); external APIs for live data (DST StatBank, Folketinget ODA) (001-danish-society-insights)

## Recent Changes
- 001-danish-society-insights: Added TypeScript 5.x (strict mode) + TanStack Start (React, TanStack Router), Visx (data visualization), Framer Motion (animations), Tailwind CSS 4 (styling)
