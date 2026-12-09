import { type ReactNode, useMemo } from 'react';
import {
  Linking,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  type TextStyle,
  useWindowDimensions,
  View,
} from 'react-native';

/**
 * 약관 마크다운을 화면에 그린다.
 * 라이브러리를 쓰지 않고, 약관 문서가 쓰는 문법만 처리한다.
 * - `## 제목`: 조항 제목
 * - 빈 줄로 나뉜 줄: 문단
 * - `1. 항목` / `- 항목`: 목록. 4칸씩 띄울 때마다 한 단계 아래 목록이다.
 *   번호 목록은 원문(노션)과 같게 단계별로 `1.` → `a.` → `i.`로 보여준다.
 *   최상위 번호는 적힌 그대로, 하위는 상위 항목마다 a(i)부터 다시 센다. `-` 목록은 불렛(•).
 * - `| a | b |`: 표 (두 번째 줄은 구분선). 화면보다 넓으면 가로로 밀어서 본다.
 *   바로 윗줄에 `<!-- widths: 150, 190, 130 -->`를 적으면 그 열 너비를 쓴다. (화면에는 안 보인다)
 * - `---`: 구분선
 * - 글 안의 `[글자](https://...)`와 맨 주소(https://...)는 누르면 브라우저로 연다.
 */

type Block =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: ListItem[] }
  | { type: 'table'; header: string[]; rows: string[][]; widths?: number[] }
  | { type: 'divider' };

interface ListItem {
  /** 0: 최상위, 1: 하위, 2: 그 아래 */
  depth: number;
  /** '1.', 'a.', 'i.' 또는 '•' */
  marker: string;
  text: string;
}

const LIST_ITEM = /^( *)(\d+\.|-) (.*)$/;
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];

/** 하위 번호 목록의 표시 (노션 방식): 1단계 아래는 a, b, c / 2단계 아래는 i, ii, iii */
const subMarker = (depth: number, index: number) =>
  depth === 1
    ? `${String.fromCharCode(97 + index)}.`
    : `${ROMAN[index] ?? index + 1}.`;

const TABLE_WIDTHS = /^<!--\s*widths:\s*([\d,\s]+)-->$/;

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.trim());

function parse(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  // 바로 다음 표에 쓸 열 너비 (<!-- widths: ... -->)
  let pendingWidths: number[] | undefined;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    const widthsMatch = trimmed.match(TABLE_WIDTHS);

    if (!trimmed) {
      i += 1;
    } else if (widthsMatch) {
      pendingWidths = widthsMatch[1].split(',').map((w) => Number(w.trim()));
      i += 1;
    } else if (trimmed.startsWith('## ')) {
      blocks.push({ type: 'heading', text: trimmed.slice(3) });
      i += 1;
    } else if (trimmed === '---') {
      blocks.push({ type: 'divider' });
      i += 1;
    } else if (trimmed.startsWith('|')) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i]);
        i += 1;
      }
      // 두 번째 줄(| --- | --- |)은 머리줄 구분선이라 건너뛴다.
      const [header, , ...rows] = tableLines.map(splitRow);
      blocks.push({ type: 'table', header, rows, widths: pendingWidths });
      pendingWidths = undefined;
    } else if (LIST_ITEM.test(line)) {
      const items: ListItem[] = [];
      // 단계별로 지금까지 센 번호. 상위 항목이 나오면 그 아래 단계는 처음부터 다시 센다.
      const counts: number[] = [];
      let match: RegExpMatchArray | null;
      while (i < lines.length && (match = lines[i].match(LIST_ITEM))) {
        const [, indent, marker, text] = match;
        const depth = Math.min(Math.floor(indent.length / 4), 2);
        counts.length = depth + 1;
        const index = counts[depth] ?? 0;
        counts[depth] = index + 1;
        items.push({
          depth,
          marker:
            marker === '-' ? '•' : depth === 0 ? marker : subMarker(depth, index),
          text,
        });
        i += 1;
      }
      blocks.push({ type: 'list', items });
    } else {
      blocks.push({ type: 'paragraph', text: trimmed });
      i += 1;
    }
  }
  return blocks;
}

/** 조항 제목 단위로 묶는다. 첫 조항 앞의 머리말은 제목 없는 묶음이 된다. */
function groupSections(blocks: Block[]) {
  const sections: { title: string | null; blocks: Block[] }[] = [];
  for (const block of blocks) {
    if (block.type === 'heading') {
      sections.push({ title: block.text, blocks: [] });
    } else {
      if (sections.length === 0) sections.push({ title: null, blocks: [] });
      sections[sections.length - 1].blocks.push(block);
    }
  }
  return sections;
}

// ── 글 안의 링크 ─────────────────────────────────────────

const LINK = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s)]+)/g;

/**
 * 한글 글자 사이에 폭 없는 공백(U+200B)을 넣어 어느 글자에서나 줄을 바꿀 수 있게 한다.
 * 기기는 한글을 띄어쓰기(단어) 단위로 줄바꿈해서 줄 끝이 들쭉날쭉해지는데,
 * 디자인처럼 줄을 끝까지 채우려는 것이다. 폭이 없어 화면에는 보이지 않는다.
 */
const breakAnywhere = (text: string) =>
  text.replace(/([가-힣])(?=[가-힣])/g, '$1\u200B');

function RichText({
  text,
  style,
}: {
  text: string;
  style: StyleProp<TextStyle>;
}) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label, url, bareUrl] = match;
    const index = match.index ?? 0;
    if (index > last) parts.push(breakAnywhere(text.slice(last, index)));
    const href = url ?? bareUrl;
    parts.push(
      <Text
        key={index}
        style={styles.link}
        onPress={() => Linking.openURL(href)}
        accessibilityRole='link'
      >
        {label ? breakAnywhere(label) : bareUrl}
      </Text>,
    );
    last = index + whole.length;
  }
  if (last < text.length) parts.push(breakAnywhere(text.slice(last)));
  return <Text style={style}>{parts}</Text>;
}

// ── 표 ─────────────────────────────────────────────────

/**
 * 열 너비를 따로 적지 않은 표의 기본값 (디자인 값): 첫 열 96, 마지막 열 160, 그 사이 210.
 * 화면이 더 넓으면 비율대로 늘린다.
 */
const columnWidth = (index: number, count: number) =>
  index === 0 ? 96 : index === count - 1 ? 160 : 210;

function Table({
  header,
  rows,
  widths: givenWidths,
  availableWidth,
}: {
  header: string[];
  rows: string[][];
  widths?: number[];
  availableWidth: number;
}) {
  const widths = header.map(
    (_, index) => givenWidths?.[index] ?? columnWidth(index, header.length),
  );
  const naturalWidth = widths.reduce((sum, width) => sum + width, 0);
  // 표 바깥 테두리(좌우 1씩)를 뺀 안쪽 너비
  const innerWidth = availableWidth - TABLE_BORDER * 2;
  const scrollable = naturalWidth > innerWidth;
  const scale = scrollable ? 1 : innerWidth / naturalWidth;

  const renderRow = (cells: string[], isHeader: boolean) =>
    cells.map((cell, index) => (
      <View
        key={index}
        style={[
          styles.cell,
          isHeader && styles.headerCell,
          { width: widths[index] * scale },
        ]}
      >
        <RichText
          text={cell}
          style={
            isHeader
              ? styles.headerText
              : index === 0
                ? styles.firstColumnText
                : styles.cellText
          }
        />
      </View>
    ));

  return (
    <ScrollView
      horizontal
      scrollEnabled={scrollable}
      showsHorizontalScrollIndicator={false}
    >
        <View style={styles.table}>
          <View style={styles.row}>{renderRow(header, true)}</View>
          {rows.map((row, index) => (
            <View key={index} style={styles.row}>
              {renderRow(row, false)}
            </View>
          ))}
      </View>
    </ScrollView>
  );
}

// ── 문서 ─────────────────────────────────────────────────

/** 화면 좌우 여백 (디자인 값) */
const HORIZONTAL_PADDING = 20;

function BlockView({ block, width }: { block: Block; width: number }) {
  switch (block.type) {
    case 'paragraph':
      return <RichText text={block.text} style={styles.body} />;
    case 'list':
      return (
        <View>
          {block.items.map((item, index) => (
            <View
              key={index}
              style={[styles.listItem, { paddingLeft: item.depth * MARKER_WIDTH }]}
            >
              <Text style={[styles.body, styles.marker]}>{item.marker}</Text>
              <RichText text={item.text} style={[styles.body, styles.flex1]} />
            </View>
          ))}
        </View>
      );
    case 'table':
      return (
        <Table
          header={block.header}
          rows={block.rows}
          widths={block.widths}
          availableWidth={width}
        />
      );
    case 'divider':
      return <View style={styles.divider} />;
    default:
      return null;
  }
}

export function PolicyDocument({ markdown }: { markdown: string }) {
  const sections = useMemo(() => groupSections(parse(markdown)), [markdown]);
  const { width: screenWidth } = useWindowDimensions();
  const contentWidth = screenWidth - HORIZONTAL_PADDING * 2;

  return (
    <View style={styles.document}>
      {sections.map((section, index) => (
        <View key={index} style={styles.section}>
          {section.title && <Text style={styles.heading}>{section.title}</Text>}
          {/* 문단·목록·표 사이는 한 줄(22) 띄운다. */}
          <View style={styles.sectionBody}>
            {section.blocks.map((block, blockIndex) => (
              <BlockView key={blockIndex} block={block} width={contentWidth} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

/** 번호 칸 너비 = 하위 목록 들여쓰기 (디자인 값) */
const MARKER_WIDTH = 21;
const TABLE_BORDER = 1;

const styles = StyleSheet.create({
  document: {
    rowGap: 20,
    paddingTop: 12,
    paddingHorizontal: HORIZONTAL_PADDING,
  },
  section: {
    rowGap: 8,
  },
  sectionBody: {
    rowGap: 22,
  },
  heading: {
    fontSize: 16,
    fontWeight: '700',
    color: '#282828',
  },
  body: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    color: '#555555',
  },
  flex1: {
    flex: 1,
  },
  listItem: {
    flexDirection: 'row',
  },
  marker: {
    width: MARKER_WIDTH,
  },
  link: {
    color: '#00A775',
    textDecorationLine: 'underline',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F1F1',
  },
  table: {
    borderWidth: TABLE_BORDER,
    borderColor: '#F1F1F1',
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    padding: 10,
    borderWidth: 0.5,
    borderColor: '#F1F1F1',
  },
  headerCell: {
    paddingVertical: 4,
    backgroundColor: '#F8F8F8',
  },
  headerText: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
    color: '#282828',
  },
  firstColumnText: {
    fontSize: 12,
    lineHeight: 24,
    fontWeight: '500',
    color: '#555555',
  },
  cellText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '400',
    color: '#555555',
  },
});
