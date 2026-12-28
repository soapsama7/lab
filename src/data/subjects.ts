export const subjects = [
  {
    id: 'data',
    name: '数据结构',
    en: 'Data Structures',
    experiments: ['二叉树遍历', '排序算法'],
    path: 'M24 9L10 28M24 9L38 28M10 28L18 41',
    nodes: [
      [24, 9],
      [10, 28],
      [38, 28],
      [18, 41],
    ],
  },
  {
    id: 'architecture',
    chapters: [
      {
        number: 2,
        title: '数据的表示和运算',
        entries: [
          {
            name: '整数的机器级表示',
            url: '#/architecture/signed',
            load: () => import('../experiments/signed/SignedLab.vue'),
          },
          {
            name: '移位运算',
            url: '#/architecture/shift',
            load: () => import('../experiments/shift/ShiftLab.vue'),
          },
          {
            name: '补码加减与溢出判断',
            url: '#/architecture/adder',
            load: () => import('../experiments/adder/AdderLab.vue'),
          },
        ],
        planned: ['IEEE 754 浮点数'],
      },
      {
        number: 3,
        title: '存储系统',
        entries: [],
        planned: ['Cache 地址映射'],
      },
    ],
    name: '计算机组成原理',
    en: 'Computer Architecture',
    path: 'M12 12H36V36H12ZM18 6V12M30 6V12M18 36V42M30 36V42M6 18H12M6 30H12M36 18H42M36 30H42M19 19H29V29H19Z',
    nodes: [[24, 24]],
  },
  {
    id: 'os',
    name: '操作系统',
    en: 'Operating Systems',
    experiments: ['进程调度', '页面置换'],
    path: 'M5 10H24V17H5ZM20 21H42V28H20ZM9 32H30V39H9Z',
    nodes: [[38, 13]],
  },
  {
    id: 'network',
    name: '计算机网络',
    en: 'Computer Networks',
    experiments: ['TCP 三次握手', '滑动窗口'],
    path: 'M7 25L26 7L41 24L25 41ZM7 25L41 24',
    nodes: [
      [7, 25],
      [26, 7],
      [41, 24],
      [25, 41],
    ],
  },
]
export type Subject = (typeof subjects)[number]
