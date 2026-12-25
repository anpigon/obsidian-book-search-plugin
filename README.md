# Obsidian Book Search Plugin

![GitHub Actions Workflow Status](https://img.shields.io/github/actions/workflow/status/anpigon/obsidian-book-search-plugin/release.yml?logo=github)
![GitHub release (latest SemVer)](https://img.shields.io/github/v/release/anpigon/obsidian-book-search-plugin?sort=semver)
![GitHub Downloads (all assets, all releases)](https://img.shields.io/github/downloads/anpigon/obsidian-book-search-plugin/total)
[![Korean](https://img.shields.io/badge/Language-한국어-blueviolet)](README.ko.md)

Easily create book notes.

Website: https://anpigon.github.io/obsidian-book-search-plugin/

<br>

## Changelog

To view the changelog for the latest and previous versions, please click [here](https://github.com/anpigon/obsidian-book-search-plugin/releases) to visit the GitHub releases page for the Obsidian Book Search Plugin.

<br>

## Demo

https://user-images.githubusercontent.com/3969643/184918274-8ad24546-2e01-4288-a855-c8eeb1feca7d.mp4

<br>

## Description

Search for books by:

- A book title, author, publisher or ISBN (10 or 13).

Searches Open Library (no API key needed), Google Books (your own API key required) or Kakao (your own API key required) to get the book information.

<br>

## How to install

Click the link to install the Book Search plugin: [Install Link](https://obsidian.md/plugins?id=obsidian-book-search-plugin)

Or search for "Book Search" in Obsidian's community plugins and install it.

<img width="700" src="https://user-images.githubusercontent.com/3969643/184918934-585375a9-7b25-4905-81c8-5f092ed74991.png">

### Enhancements: Cover Image Display in Search Results

We've introduced a new setting in our plugin that allows users to display cover images alongside book suggestions in the search results. This feature aims to enrich the search experience by providing visual cues, making it easier for users to identify books at a glance. The cover images are designed to complement the textual information, offering a more engaging and intuitive search interface.

By default, this feature is **disabled** to maintain a clean, text-focused search experience. Users who prefer to keep their search results streamlined without images will find the default setting optimized for their preference.

#### Enabling Cover Images

To activate cover images in your search results:

1. Go to the plugin settings.
2. Find the **"Show cover images in search"** option.
3. Switch the toggle to **on** to enable cover images.

#### CSS Styling for Cover Images

For those who enable this feature, we've added CSS styling to ensure that cover images are displayed effectively without disrupting the flow of information. To add this CSS snippet in Obsidian, you can either include it directly in your plugin's CSS file or insert it into Obsidian's custom CSS section for your vault. Here's how to add the CSS snippet for styling the book suggestions with cover images:

1. Open Obsidian.
2. Navigate to Settings > Appearance.
3. Under the CSS Snippets section, click on Open snippets folder.
4. Create a new .css file in this folder and paste the following CSS snippet into the file.
5. Go back to Obsidian, and under CSS Snippets, turn on the snippet you just added.

```css
.book-suggestion-item {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.book-cover-image {
  max-width: 100px;
  max-height: 100px;
  margin-right: 10px;
  object-fit: cover;
  border-radius: 3px;
}

.book-text-info {
  flex-grow: 1;
}
```

<br>

## How to use

### 1. Click the ribbon icon, or execute the command "Create new book note".

<img width="600" src="https://user-images.githubusercontent.com/3969643/161973483-ab007598-e0b8-433f-9697-75ee0ef74195.png">

### 2. Search for books by keywords.

If you select text in the editor before running a command, the search box is filled with it, so you can edit it and then search. You can turn this off with the "Use selected text as search query" setting.

<img width="600" src="https://user-images.githubusercontent.com/3969643/161973979-51f642c9-626a-4015-a7e9-dfdbe6ec2cbc.png">

### 3. Select the book from the search results.

<img width="600" src="https://user-images.githubusercontent.com/3969643/161974310-13c3b39b-51dc-472f-b787-db64f74caf74.png">

### 4. Voila! A note has been created.

<img width="600" src="https://user-images.githubusercontent.com/3969643/161974593-1b7bfe69-cb9d-47d7-a43d-1d725295a122.png">

### Update an existing book note

If the note for the book you select already exists, **Create new book note** asks what to do. Press Esc to do nothing. The note is found by its file name only, so check that it is the same book or edition before you update it.

- **Open the existing note** opens it and changes nothing.
- **Update it, keep my text** applies your current template:
  - Properties that the note does not have are added. Existing values are never changed, and no property is removed.
  - If the note has the keep line `%%==BOOK_SEARCH_KEEP==%%`, the text between the properties and that line is replaced with the text of the template. The keep line and everything below it stay as they are.
  - If the note has no keep line, its text is not changed.

The keep line has to be on a line of its own, below the properties. Add it to your template where your own writing should start, so that new notes have it:

```
---
title: <%=JSON.stringify(book.title || '')%>
status: unread
---

# {{title}}

%%==BOOK_SEARCH_KEEP==%%
## My notes
```

In a note that you made earlier, add the line yourself above the text you want to keep. Check what is above it, because the update replaces that text. With Templater installed, only the commands in the part of the template that goes into the note are run. The exception is a template with a script above its properties: everything above the keep line is then run to find the properties, even for a note without a keep line.

<br>

### Insert a book into the current note

Run the command "Insert book at cursor" while editing a note, for example a reading list. The template is rendered and inserted at the cursor, replacing any selected text. Its frontmatter is left out, so your template needs text below the frontmatter; to add the properties to a note, use "Insert the metadata". If the Templater plugin is installed, commands in the inserted text are run, so `tp.file` commands act on the current note.

<br>

### Append books to one note

Set **Note to append to** in the settings, then run the command **Append book to note**. The book is added on a new line at the end of that note, and existing text is not changed. The note and its folders are created if they do not exist.

- One list for all books: `Antilibrary`
- The daily note: `Daily/{{DATE:YYYY-MM-DD}}`, with the folder and date format of your daily notes. A daily note created this way does not get the daily note template.

The name can also use the template variables, such as `Authors/{{author}}`. By default the added line is `- [[{{noteName}}]]`, a link to the book note: `{{noteName}}` is the file name the plugin gives that note with your current file name format. A `[[{{title}}]]` link breaks when the file name format differs from the title. To change it, choose an **Append template file**. Its frontmatter is left out, so for a Dataview table use inline fields, for example:

```
- [[{{noteName}}]] by {{author}} [status:: unread] [year:: {{publishYear}}]
```

## How to use settings

<img width="700"  src="https://user-images.githubusercontent.com/3969643/184919550-68eff0e4-2b02-41bb-8f17-30a5354359a3.png">

### New file location

Set the folder location where the new file is created. Otherwise, a new file is created in the Obsidian Root folder.

You can use the same variables as in the file name, for example `Books/{{author}}/{{title}}`. Missing folders are created. Characters that are not allowed in file names are removed from the variable values, and a folder name that ends up empty is skipped. If cover images are saved, a short code is added to the image file name when the folder setting has variables, the file name format creates subfolders, or the file name format has no `{{title}}`, so that different books do not share a cover.

A note name that ends in `]` would break `[[links]]` to it, so that last pair of brackets becomes parentheses: `A [2nd ed]` is saved as `A (2nd ed)`.

### New file name

You can set the file name format. The default format is `{{title}} - {{author}}`.
You can use `{{DATE}}` or `{{DATE:YYYYMMDD}}` to set a unique file name.
To put the publication year in the name, use `{{publishYear}}`, for example `{{title}} ({{publishYear}})`.
For a short file name, use `{{citekey}}`: the first author's family name, the publication year and the first word of the title, such as `smith2020deep`. Names in "given family" order are assumed. As with any file name, no second note is created when one with the same name already exists: the plugin [asks what to do with it](#update-an-existing-book-note). This happens more easily with a short key, so check that it is the same book before you update the note.

Use `/` (or `\`) to create subfolders under the new file location: `{{author}}/{{title}}` creates the note `title.md` in a folder named after the author. Only separators you type in the setting create folders; a `/` inside a book title or author name is removed. Several authors stay in one folder, such as `First Author, Second Author`.

### Template file

You can set the template file location. There is an example template at the bottom.

### Your categories

Services often return many or very broad categories. To use your own instead, write them in **Your categories**, one per line. After you choose a book, you pick one of them, and it becomes both `{{category}}` and `{{categories}}`. The last choice in the list keeps what the service returned. Leave the setting empty to turn this off.

**Append book to note** asks only when a category variable is used in the append template, the note path, the file name format or the frontmatter setting.

### Service Provider

You can set up the services that you use to search for books. Google, Kakao(카카오) and Open Library are available now.

Open Library is the default for new installs and works without an API key. Google Books requires your own API key (see [How to add a Google Books API key](#how-to-add-an-api-key-to-bypass-rate-limits)). If you already use Google without a key, searches fail until you add one or switch the service provider.

#### Kakao (Korean books)

Kakao book search needs your own REST API key. It is free (the Daum search API allows 30,000 book searches per day per app).

1. Sign in to [Kakao Developers](https://developers.kakao.com) and create an app (**My Application > Add application**).
2. Open the app's **App keys** page and copy the **REST API key** (not the JavaScript, Native app or Admin key).
3. In Obsidian, open the plugin settings, set **Service provider** to `kakao`, paste the key under **Kakao API > Kakao REST API key** and press **Save key**.
4. Press **API check** to send a real request and confirm the key works.

Do not share your REST API key with anyone and do not post it publicly (for example in an issue or a screenshot). The key is stored in the plugin's `data.json` inside your vault, so exclude it from public sync or backups if you share your vault.

Open Library requires no API key. It uses the preferred locale to pick the best matching edition of each book.

### Cover Image Edge Curl

By default, the Google Books API adds a "page curl" effect to image thumbnails. Disabling this toggle will remove this effect from the cover images.

### Cover Image Saving

This feature allows for the automatic downloading and saving of book cover images directly into your Obsidian vault.
By default, this option is turned off and can be activated in the plugin settings.
Upon enabling, you can designate a specific folder within your vault for storing these images, streamlining the management of book cover resources within your notes.
To include these images in your notes, use the `{{localCoverImage}}` variable.

When you use a variable inside a `<% %>` script block, always put it inside quotes, for example `"{{title}}"`.

## Example template

Please also find a definition of the variables used in this template below (see: [Template variables definitions](#template-variables-definitions)).

```
---
tag: 📚Book
title: <%=JSON.stringify(book.title || '')%>
subtitle: <%=JSON.stringify(book.subtitle || '')%>
author: <%=JSON.stringify(book.authors || [])%>
category: <%=JSON.stringify(book.categories || [])%>
publisher: <%=JSON.stringify(book.publisher || '')%>
publish: {{publishDate}}
total: {{totalPage}}
isbn: {{isbn10}} {{isbn13}}
cover: {{coverUrl}}
localCover: {{localCoverImage}}
status: unread
created: {{DATE:YYYY-MM-DD HH:mm:ss}}
updated: {{DATE:YYYY-MM-DD HH:mm:ss}}
---

%% To use an image URL from the server, use the following syntax: %%
<%* if ("{{coverUrl}}" !== "") { tR += `![cover|150]({{coverUrl}})` } %>

%% To save images locally, enable the 'Enable cover image save' option in the settings and enter as follows: %%
<%* if ("{{localCoverImage}}" !== "") { tR += `![[{{localCoverImage}}|150]]` } %>

# {{title}}

```

> [!note] Why some properties use `JSON.stringify`
> `title: "{{title}}"` breaks all properties of the note when the title contains `"`, and `title: {{title}}` breaks them when it contains `: `. `JSON.stringify` quotes the value correctly in both cases.

> [!note] Why the cover lines use `{{coverUrl}}` instead of `tp.frontmatter`
> The plugin replaces `{{...}}` variables before Templater runs, so `"{{coverUrl}}"` is already the real URL (or an empty string) when the script executes.
> `tp.frontmatter.cover` does not work here: while Templater processes a new note, `tp.frontmatter` only sees the frontmatter that already exists in the file, not the frontmatter written by the template itself ([Templater#1631](https://github.com/SilentVoid13/Templater/issues/1631)). It would only work when you apply the template to a note that already has those properties. The same applies to `localCover`.

<br>

## Dataview rendering

<img width="1024" alt="" src="https://user-images.githubusercontent.com/3969643/184546096-82ccaae6-9893-411b-aed6-a72c54f72cb2.png">

Here is the dataview query used in the demo

````
# 📚 My Bookshelf

```dataview
TABLE WITHOUT ID
	status as Status,
	rows.file.link as Book
FROM  #📚Book
WHERE !contains(file.path, "Templates")
GROUP BY status
SORT status
```

## List of all books

```dataview
TABLE WITHOUT ID
	status as Status,
	"![|60](" + cover + ")" as Cover,
	link(file.link, title) as Title,
	author as Author,
	join(list(publisher, publish)) as Publisher
FROM #📚Book
WHERE !contains(file.path, "Templates")
SORT status DESC, file.ctime ASC
```
````

The banner at the top of the document is rendered using [Obsidian-banners](https://github.com/noatpad/obsidian-banners) plugin.

<br>

## Template variables definitions

Please find here a definition of the possible variables to be used in your template. Simply write `{{name}}` in your template, and replace name by the desired book data, including:

| Field           | Description                                                                                                                                        |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| title           | The title of the book.                                                                                                                             |
| subtitle        | The subtitle of the book; may be absent.                                                                                                           |
| author          | A comma-separated string containing the names of the book's authors, indicating that multiple authors can be represented within a single string.   |
| authors         | An array of strings, each element representing the name of one of the book's authors, indicating that multiple authors can be listed individually. |
| authorLinks     | Authors as links: `[[A]], [[B]]`, or a list as a frontmatter property of a template. Empty in file names.                                          |
| translator      | A comma-separated string of the book's translators; may be empty. Provided by Kakao.                                                               |
| translators     | An array of the book's translators; may be empty. Provided by Kakao.                                                                               |
| category        | A comma-separated string indicating the book's category or categories, allowing representation of multiple categories within a single string.      |
| categories      | An array of strings, each representing a different category that the book belongs to, indicating that a book can fall into multiple categories.    |
| description     | Book description (the abstract).                                                                                                                   |
| publisher       | The publisher of the book.                                                                                                                         |
| totalPage       | The total number of pages in the book.                                                                                                             |
| coverUrl        | Book cover image URL.                                                                                                                              |
| coverSmallUrl   | A smaller book cover image URL.                                                                                                                    |
| localCoverImage | Local path for the downloaded cover image. Requires activation of "Enable cover image save".                                                       |
| publishDate     | The publication date as provided by the service (e.g. `2009-10-13`).                                                                               |
| publishYear     | The year of `publishDate` (first 4 digits), empty if unknown. Usable in the file name and the template.                                            |
| isbn10          | ISBN10                                                                                                                                             |
| isbn13          | ISBN13                                                                                                                                             |
| language        | Language code such as `en` or `ko`. Provided by Google Books and Open Library.                                                                     |
| format          | Binding or medium of the edition, such as `Paperback`. Provided by Open Library.                                                                   |
| series          | Series name. Provided by Open Library.                                                                                                             |
| seriesNumber    | Position in the series, such as `2` or `1-3`. Provided by Open Library.                                                                            |
| rating          | Average rating given by the service, from Google Books or Open Library. It is not your own rating.                                                 |
| asin            | Amazon ID of the edition. Provided by Open Library, which has it for only a small share of editions.                                               |
| citekey         | Short citation key from the first author, year and title, such as `smith2020deep`. Usable in the file name.                                        |
| noteName        | File name of the book note with the current file name format, without folders or `.md`. Use it in links, such as `[[{{noteName}}]]`.               |
| firstPublishYear | Year the work was first published, while `publishYear` is that of this edition. Provided by Open Library.                                           |
| dewey            | Dewey Decimal number, such as `813.54`, of the edition, or of the work when its editions agree. Provided by Open Library, often empty. Its `.` is removed in file and folder names.                           |

<br>

## Advanced

### Inline Script

- The object "book" gives access to all attributes managed by the plugin.
- Using `<%= book %>` one can manipulate the different attributes, or use all attributes together.

#### To print out a book object:

````
```json
<%=book%>
```
````

or

````
```json
<%=JSON.stringify(book, null, 2)%>
```
````

#### When you want to list or link authors:

The simple way to link the authors is `{{authorLinks}}`:

```
---
authors: {{authorLinks}}
---
```

For a book by two authors, the note gets:

```
---
authors:
  - "[[First Author]]"
  - "[[Second Author]]"
---
```

Outside the frontmatter it renders as `[[First Author]], [[Second Author]]`. The characters `[ ] | # ^` in a name are replaced with spaces, and the variable is empty in file and folder names.

For other formats, use an inline script:

```
---
authors: <%=(book.authors || []).map(author=>`\n  - ${author}`).join('')%>
---

authors: <%=(book.authors || []).map(author => `[[${author}]]`).join(', ')%>
```

#### When you want to list or link categories:

```
---
categories: <%=(book.categories || []).map(category=>`\n  - ${category}`).join('')%>
---

categories: <%=(book.categories || []).map(category => `[[${category}]]`).join(', ')%>
```

#### When you want to isolate publication year

Use the `{{publishYear}}` variable (it also works in the file name format):

```
published_at: {{publishYear}}
```

or, in an inline script (`substring(0, 4)` only works when the date starts with the year, e.g. `2009-10-13`):

```
published_at: <%= (book.publishDate || '').match(/\d{4}/)?.[0] ?? '' %>
```

#### When you want to link the book on Goodreads

Goodreads can open a book by ISBN, so this works in your template:

```
goodreads: https://www.goodreads.com/book/isbn/{{isbn10}}
```

#### When you want to limit the length of the description

Use an inline script with `substring` (here, the first 300 characters). `JSON.stringify` quotes the text so characters such as `:` or line breaks stay valid YAML:

```
description: <%= JSON.stringify((book.description || '').substring(0, 300)) %>
```

#### When you want to have the publication date under the format YYYYMMDD and not YYYY-MM-DD

```
published_at: <%= book.publishDate.replace(/-/g,'') %>
```

<a name="how-to-add-an-api-key-to-bypass-rate-limits"></a>

### How to add a Google Books API key

Google Books no longer allows searches without an API key. To search with Google, add your own key. Without one, use Open Library, which needs no key.

Here's how to create and use one:
- Create a project on [Google Cloud](https://console.cloud.google.com/projectcreate)
- Enable the Books API for your project using the [Books API page](https://console.cloud.google.com/apis/library/books.googleapis.com)
- Create an API key for your Google Cloud project using the [Google Cloud Credentials](https://console.cloud.google.com/apis/credentials) page
- To limit the security risks of losing that key, you can edit it, and click on "Restrict key" under "API restrictions", then select only the "Books API" API
- Add the API key to the settings of the Book Search plugin, under "Set API key"
- Once added, click on "Save key", then "API check"

### About "Request failed, status 503" errors

The Google Books API intermittently responds with `503 Service temporarily unavailable` (`backendFailed`), even for valid requests with a valid API key. This is a server-side issue at Google and can affect a large share of requests during degraded periods.

The plugin automatically retries temporary server errors (502, 503 and 504) a few times with increasing delays before giving up, so most searches succeed after a short delay. If a search still fails with a 502, 503 or 504 error, wait a moment and try again. 429 errors caused by the daily quota are not retried, because retrying cannot succeed. Without an API key, add one; with a key, wait for your quota to reset or switch provider.


<br>

## License

[Obsidian Book Search Plugin](https://github.com/anpigon/obsidian-book-search-plugin) is licensed under the MIT License. Refer to [LICENSE](LICENSE.txt) for more information.

<br>

## Contributing

Feel free to contribute.

You can create an [issue](https://github.com/anpigon/obsidian-book-search-plugin/issues) to report a bug, suggest an improvement for this plugin, ask a question, etc.

You can make a [pull request](https://github.com/anpigon/obsidian-book-search-plugin/pulls) to contribute to this plugin development.

<br>

## Support

If this plugin helped you and you wish to contribute :)

Buy me coffee on [buymeacoffee.com/anpigon](https://www.buymeacoffee.com/anpigon)

<a href="https://www.buymeacoffee.com/anpigon" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" height="60"></a>

