#set page(paper: "a5", margin: (x: 16mm, y: 17mm), numbering: "1")
#set document(title: [$title$], author: "$for(by-author)$$it.name.literal$$sep$, $endfor$")
#set text(font: "DejaVu Serif", size: 11pt, lang: "pt")
#set par(leading: 0.63em)
#show heading: set text(font: "DejaVu Sans", fill: rgb("#17564e"))
#show heading.where(level: 1): it => {
  pagebreak(weak: true)
  v(2mm)
  it
  line(length: 100%, stroke: 0.6pt + rgb("#42786c"))
}
#align(left + horizon)[
  #text(26pt, font: "DejaVu Sans", weight: "bold", fill: rgb("#17564e"))[$title$]
  #v(3mm)
  #text(14pt)[$subtitle$]
  #v(12mm)
  #text(11pt)[$for(by-author)$$it.name.literal$$sep$, $endfor$]
]
