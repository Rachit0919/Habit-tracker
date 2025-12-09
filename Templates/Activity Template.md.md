---

## id: <% tp.date.now("YYYYMMDDHHmmss") %> name: <% tp.file.title %> type: time category: general created: <% tp.date.now("YYYY-MM-DD HH:mm") %> active_timer: false current_start: total_today: 0

# <% tp.file.title %>

## Quick Actions

```button
name Start Timer
type command
action Templater: Open Insert Template Modal
templater: true
```

^button-start

```button
name Stop Timer
type command
action Templater: Open Insert Template Modal
templater: true
```

^button-stop

---

## Time Entries

<!-- Time entries will appear below -->

---

## Today's Summary

```dataview
TABLE WITHOUT ID
  date(dateformat(date(file.frontmatter.created), "yyyy-MM-dd")) as "Date",
  file.frontmatter.total_today + " min" as "Total Time"
WHERE file = this.file
```

---

## Notes

Add any notes about this activity here...