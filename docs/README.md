# Documentation

Docs that live with the code: they change in the same pull request as the code they describe. If a doc and the code disagree, the code wins and the doc gets fixed.

| Doc                                      | What                                                                  |
| ---------------------------------------- | --------------------------------------------------------------------- |
| [architecture.md](architecture.md)       | Packages, layers, the `Platform` boundary, rendering, state, storage. |
| [data-model.md](data-model.md)           | Project schema: entities, variables, content languages, migrations.   |
| [file-format.md](file-format.md)         | The `.ttb` file today and the planned file-based project folder.      |
| [development.md](development.md)         | Setup, everyday tasks, how to change the schema or add a feature.     |
| [html-templates.md](html-templates.md)   | Writing card templates in HTML/CSS: bindings, limits, security.       |
| [template-shapes.md](template-shapes.md) | Template outlines: custom shapes, offsets, the Shape mode, checks.    |
| [physical-layers.md](physical-layers.md) | Layers (sheets of material): model, holes, editor, print by material. |
| [deployment.md](deployment.md)           | Cloudflare Pages deploy and its one-time setup.                       |
| [adr/](adr/README.md)                    | Architecture decision records: why things are the way they are.       |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | Code rules, pull request size limit, checks, git conventions.         |

## What goes here

- Approved decisions and how the code works now.
- Planned work only when it is already decided; mark it **Planned** and say which stage brings it.

Plans, reviews and open questions stay outside the repository: they are temporary and interactive, and they become docs or ADRs here once decided.
