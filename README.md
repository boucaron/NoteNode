# NoteNode: Your Minimalist Note-Taking Companion

**NoteNode** is designed for those who cherish simplicity without sacrificing functionality. It's a sleek, user-friendly tool that lets you create, edit, and organize your notes in a hierarchical tree structure. With **NoteNode**, your thoughts are just a few clicks away from being neatly categorized and easily accessible.

# License
This project is licensed under the MIT License - see the LICENSE.md file for details.


# Key Features

- **Tree Structure**: Organize your notes with ease. Whether it's for personal journaling, project management, or academic research, NoteNode's tree view helps you keep your notes structured and findable.
- **VDitor Integration**: Enjoy an intuitive editing experience thanks to VDitor :vditor:. It's not just about typing text; it's about how you visualize your ideas. VDitor's rich text capabilities make editing your notes a breeze.
- **Advanced Markdown Support**: NoteNode isn't just for plain text. With support for Katex for mathematical expressions and Mermaid for diagrams, your notes can include complex content without needing external tools.
- **Minimalist Design**: Focused on what matters - your content. A clean, dark-themed interface ensures your notes are the star, with all controls subtly placed for when you need them.
- **Easy Access and Editing**: Quickly jump between notes, edit on the fly, and save with a single click. NoteNode is built for efficiency, making note-taking and organization a part of your workflow, not a chore.
- **Cross-Platform**: Whether you're on a desktop or browsing on your phone, NoteNode adapts, ensuring your notes are always at your fingertips.

---

**NoteNode** is more than just a note-taking app; it's a personal knowledge management system that respects your time and enhances your productivity. Dive into a world where your notes are organized, accessible, and beautifully presented. Welcome to NoteNode, where simplicity meets power.

# Emoticons

👍 🇱🇺 🚀️ 😄 🎉️ :vditor:

Simply type `:`, the editor will switch to the Emoticons mode, then you can type the prefix of the emoticon you want, once selected, type on the Enter key.


# Math (KaTeX)

All specific 'plugins' are utilized by starting with three backticks followed by the plugin's name. On the next line, you enter the required content for the plugin, and then you conclude by closing with three backticks.


```math
E = mc^2
```

```math
\def\arraystretch{1.5}
   \begin{array}{c:c:c}
   a & b & c \\ \hline
   d & e & f \\
   \hdashline
   g & h & i
\end{array}
```

Reference: [https://katex.org/docs/supported](https://katex.org/docs/supported)


# MermaidJS

Take advantage of the impressive list of diagrams and graphs in MermaidJS

```mermaid
erDiagram
          CUSTOMER }|..|{ DELIVERY-ADDRESS : has
          CUSTOMER ||--o{ ORDER : places
          CUSTOMER ||--o{ INVOICE : "liable for"
          DELIVERY-ADDRESS ||--o{ ORDER : receives
          INVOICE ||--|{ ORDER : covers
          ORDER ||--|{ ORDER-ITEM : includes
          PRODUCT-CATEGORY ||--|{ PRODUCT : contains
          PRODUCT ||--o{ ORDER-ITEM : "ordered in"
```

```mermaid
mindmap
  root((mindmap))
    Origins
      Long history
      ::icon(fa fa-book)
      Popularisation
        British popular psychology author Tony Buzan
    Research
      On effectiveness<br/>and features
      On Automatic creation
        Uses
            Creative techniques
            Strategic planning
            Argument mapping
    Tools
      Pen and paper
      Mermaid
```

```mermaid
timeline
    title History of Social Media Platform
    2002 : LinkedIn
    2004 : Facebook
         : Google
    2005 : Youtube
    2006 : Twitter
```

Reference: [https://mermaid.js.org/intro/syntax-reference.html](https://mermaid.js.org/intro/syntax-reference.html)

# Graphviz

```graphviz
digraph 
{ A -> B
B -> C
D -> A
D -> B}
```

Reference : [https://graphviz.org/doc/info/lang.html](https://graphviz.org/doc/info/lang.html)

# Programming Language Examples

```java
class Test {

  public static void main(String[] args) {
     System.out.println("Welcome to JAVA!");
  }
 
}
```

# Dependencies

## FrontEnd
- VueJS 3.x
- Quasar 2.x (UI kit; PrimeVue has been dropped)
- Vditor (-> KaTeX, MermaidJS ...)

Check frontend/notenode-app/package.json for further details

## BackEnd
- Spring Boot 3.5.x / Java 17
- PostgreSQL 16, MinIO, Keycloak

Check backend/pom.xml for further details

# Docs

| Document | Purpose |
|---|---|
| [docs/README.md](docs/README.md) | Documentation index |
| [REPO_ANALYSIS.md](REPO_ANALYSIS.md) | Audit of what the project does, its tech, and every gap found |
| [docs/MASTER_PLAN.md](docs/MASTER_PLAN.md) | Phased master plan: Spring Boot 4, Quasar upgrade, PrimeVue cleanup, Browse.vue split, then the remaining gaps |
| [docs/SECRETS.md](docs/SECRETS.md) | Credential inventory, rotation checklist, what is still in git history |
| [setup/README.md](setup/README.md) | Bootstrap Postgres / Keycloak / MinIO, backups |
| [backend/README.md](backend/README.md) | Backend configuration (env vars / profiles) and `mvnw` builds |

# Quick start (development)

```bat
REM 1. database (see setup/README.md for the full flow)
set NOTENODE_DB_PASSWORD=<strong-password>
cd setup\sql && script.bat

REM 2. backend config template -> git-ignored local config, then fill it in
copy backend\src\main\resources\application-dev.yaml.example backend\src\main\resources\application-dev.yaml
cd ..\..\backend && mvnw spring-boot:run

REM 3. frontend
cd ..\frontend\notenode-app
copy .env.example .env.local
npm install && npm run dev -- --host
```

#  Authors
Julien BOUCARON - Initial work - [boucaron](https://github.com//boucaron)

Feel free to add your name or the names of contributors here as they join the project.



