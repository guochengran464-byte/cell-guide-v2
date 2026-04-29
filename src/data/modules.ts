import { ReactNode } from "react";

export type StepData = {
  id: string;
  title: string;
  summary: string;
  reason: string;
  code: string;
  language: string;
  parameters: {
    name: string;
    recommended: string;
    role: string;
    whenToChange: string;
  }[];
  plots: {
    description: string;
  }[];
  errors: {
    message: string;
    reason: string;
    solution: string;
  }[];
  tips: string[];
};

export type ModuleData = {
  id: string;
  title: string;
  color: string;
  darkColor: string;
  steps: StepData[];
};

export const modules: ModuleData[] = [
  {
    id: "module-1",
    title: "① scRNA-seq 单细胞转录组",
    color: "bg-blue-600",
    darkColor: "bg-blue-500",
    steps: [
      {
        id: "1a",
        title: "1a 质控 QC",
        summary: "过滤掉死细胞、双细胞（doublet）和低质量细胞，确保后续分析的每个\"细胞\"是真实完整的。",
        reason: "单细胞测序过程中会产生很多\"垃圾\"：破裂的细胞会泄漏线粒体RNA（percent.mt很高），两个细胞被包进同一个液滴就成了doublet（基因数异常高），捕获效率差的液滴只测到很少基因。如果不过滤这些，后续聚类会出现假的cluster，注释也会出错。",
        language: "r",
        code: `library(Seurat)
library(dplyr)
library(ggplot2)

# ========== 单样本加载 ==========
counts <- Read10X(data.dir = "path/to/filtered_feature_bc_matrix/")
obj <- CreateSeuratObject(counts,
  project      = "sample1",
  min.cells    = 3,      # 基因至少在3个细胞中检测到才保留
  min.features = 200)    # 细胞至少检测到200个基因才保留

# ========== 多样本批量加载 ==========
# 先准备 samples.csv：sample_id, path, condition
samples <- read.csv("samples.csv")
obj_list <- lapply(1:nrow(samples), function(i) {
  counts <- Read10X(data.dir = samples$path[i])
  CreateSeuratObject(counts,
    project      = samples$sample_id[i],
    min.cells    = 3,
    min.features = 200)
})
# 合并
merged <- merge(obj_list[[1]], obj_list[-1])

# ========== 计算QC指标 ==========
merged[["percent.mt"]] <- PercentageFeatureSet(merged, pattern = "^MT-")
# 如果是小鼠数据用 "^mt-"

# ========== 可视化（先看！再决定阈值）==========
VlnPlot(merged,
  features = c("nFeature_RNA", "nCount_RNA", "percent.mt"),
  group.by = "orig.ident",
  pt.size  = 0)   # pt.size=0 去掉散点，图更清晰

# 散点图看两两关系
FeatureScatter(merged, feature1 = "nCount_RNA", feature2 = "nFeature_RNA")
FeatureScatter(merged, feature1 = "nCount_RNA", feature2 = "percent.mt")

# ========== 过滤 ==========
merged <- subset(merged,
  nFeature_RNA > 200 &
  nFeature_RNA < 6000 &   # 根据VlnPlot调整！
  nCount_RNA   > 500 &
  percent.mt   < 20)       # 肝组织可放宽到25%

# 过滤后查看细胞数
table(merged$orig.ident)`,
        parameters: [
          { name: "min.cells", recommended: "3", role: "基因至少在N个细胞中检测到才保留", whenToChange: "一般不改，除非样本很少（<500细胞）可降到1" },
          { name: "min.features", recommended: "200", role: "细胞至少检测到N个基因", whenToChange: "低于200的\"细胞\"几乎肯定是空液滴" },
          { name: "nFeature_RNA 上限", recommended: "5000-8000", role: "过高可能是doublet", whenToChange: "看VlnPlot，取分布尾部明显断开的位置" },
          { name: "nFeature_RNA 下限", recommended: "200-500", role: "过低是空液滴或碎片", whenToChange: "看VlnPlot" },
          { name: "percent.mt", recommended: "<20%", role: "线粒体比例高=细胞膜破损", whenToChange: "肝/肾/心脏组织线粒体天然较多，可放宽到25-30%" },
          { name: "nCount_RNA 下限", recommended: "500", role: "总UMI数太少=捕获差", whenToChange: "看VlnPlot" }
        ],
        plots: [
          { description: "**Violin Plot (QC三件套)**: 每个样本一列，展示nFeature、nCount、percent.mt的分布。好的结果：各样本分布大致相似，没有某个样本特别异常。坏的结果：某个样本整体percent.mt偏高（可能实验出了问题）" },
          { description: "**FeatureScatter**: nCount vs nFeature应该呈正相关（UMI越多检测到的基因越多）。如果出现水平线或异常密集点=有问题" }
        ],
        errors: [
          { message: "Error in Read10X: not a directory", reason: "路径写错了，或者指向的是.h5文件不是文件夹", solution: "确认路径指向包含 barcodes.tsv.gz、features.tsv.gz、matrix.mtx.gz 的文件夹" },
          { message: "Error in Read10X: all features should be unique", reason: "features.tsv中有重复基因名", solution: "用 Read10X(..., unique.features = TRUE)" },
          { message: "Warning: Feature names cannot have underscores", reason: "基因名里有下划线", solution: "不影响分析，忽略即可" },
          { message: "合并后某样本细胞数为0", reason: "过滤阈值太严了", solution: "分样本看VlnPlot，调整阈值" },
          { message: "percent.mt全是0", reason: "线粒体基因名pattern不对", solution: "人用 `^MT-`，小鼠用 `^mt-`。用 `grep(\"^MT-\", rownames(obj), value=TRUE)` 检查" }
        ],
        tips: [
          "建议把过滤前后的细胞数记录下来（写在笔记本里），方便后续写方法部分",
          "不要直接用别人论文里的阈值，那是他们的数据",
          "过滤太严会丢掉真实细胞（假阴性），过滤太松会留下垃圾（假阳性），宁可稍微松一点",
          "阈值没有\"万能值\"！一定要先画VlnPlot看分布再定阈值。每个数据集、每种组织都不同"
        ]
      },
      {
        id: "1b",
        title: "1b 标准化与整合 Harmony",
        summary: "消除样本间的技术噪声（批次效应），让来自不同样本的同一种细胞能聚在一起。",
        reason: "不同样本在不同天、不同批次测序，即使同一种细胞，表达谱也会有技术性偏移。如果不校正，UMAP上同种细胞会按样本分开成一坨一坨（batch effect），你看到的\"差异\"可能只是技术噪声。Harmony是目前最常用的整合方法：速度快、效果好、不改变原始表达矩阵。",
        language: "r",
        code: `# ========== 标准化 ==========
obj <- NormalizeData(obj)                      # LogNormalize
obj <- FindVariableFeatures(obj, nfeatures = 2000)  # 找2000个高变基因
obj <- ScaleData(obj)                          # 中心化+缩放
obj <- RunPCA(obj, npcs = 50)                  # PCA降维

# 看拐点（ElbowPlot）决定用多少个PC
ElbowPlot(obj, ndims = 50)
# → 拐点在第20-30个PC附近就用 dims = 1:30

# ========== Harmony整合 ==========
library(harmony)
obj <- RunHarmony(obj, group.by.vars = "orig.ident")
# group.by.vars 告诉Harmony按哪个变量校正批次
# 如果有多层批次（如 batch + patient），可以写 c("batch", "patient")

# ========== 用Harmony的结果做后续分析 ==========
obj <- RunUMAP(obj,   reduction = "harmony", dims = 1:30)
obj <- FindNeighbors(obj, reduction = "harmony", dims = 1:30)
obj <- FindClusters(obj, resolution = 0.5)

# ========== 验证整合效果 ==========
# 按样本着色 → 应该混合良好
DimPlot(obj, group.by = "orig.ident")
# 按cluster着色
DimPlot(obj, label = TRUE)`,
        parameters: [
          { name: "nfeatures", recommended: "2000", role: "高变基因数量", whenToChange: "增加到3000可能捕获更多信号但也引入更多噪声，一般不改" },
          { name: "npcs", recommended: "50", role: "PCA计算的主成分数", whenToChange: "50足够，下游用多少个看ElbowPlot" },
          { name: "dims", recommended: "1:30", role: "用于下游分析的PC维度数", whenToChange: "看ElbowPlot拐点。一般20-40都行" },
          { name: "resolution", recommended: "0.5", role: "聚类分辨率，越大cluster越多", whenToChange: "0.3→粗分（10-15 clusters）；0.8→细分（20-30 clusters）；用clustree辅助选择" },
          { name: "group.by.vars", recommended: "\"orig.ident\"", role: "告诉Harmony按什么校正", whenToChange: "单批次用 \"orig.ident\"，多层批次用 c(\"batch\", \"patient\")" }
        ],
        plots: [
          { description: "**ElbowPlot**: 横轴PC编号，纵轴方差解释量。拐点之后的PC贡献很小。好的结果：前20-30个PC急剧下降后趋于平稳" },
          { description: "**整合前后UMAP对比**: 整合前按样本着色会分成一坨坨，整合后应该混在一起。好的结果：同种细胞不分样本地聚在一起。坏的结果：仍然按样本分开→Harmony没起作用→检查group.by.vars" }
        ],
        errors: [
          { message: "Error in RunHarmony: could not find function \"RunHarmony\"", reason: "harmony包没装", solution: "install.packages(\"harmony\")" },
          { message: "Error: cannot allocate vector of size X Gb", reason: "内存不够", solution: "减少nfeatures到1500，或用sketch-based方法" },
          { message: "整合后所有细胞混成一坨", reason: "过度整合，把生物学差异也消除了", solution: "降低Harmony的theta参数（默认2）到1" },
          { message: "整合后仍然按样本分离", reason: "批次效应太强", solution: "增加max.iter.harmony到20（默认10）" },
          { message: "FindClusters: Object does not have a Neighbors graph", reason: "忘了跑FindNeighbors", solution: "加上 FindNeighbors(obj, reduction = \"harmony\", dims = 1:30)" }
        ],
        tips: [
          "reduction = \"harmony\"！不是默认的\"pca\"。RunUMAP和FindNeighbors都要写这个参数",
          "不要在整合之前就做FindClusters，那样聚类用的是未校正的PCA，batch effect会混进来",
          "resolution没有\"正确\"值。先用0.5看看，太多就降，太少就升。用 `clustree::clustree(obj)` 可以看不同resolution下cluster怎么拆分合并",
          "另一种方法：SCTransform可以替代NormalizeData+FindVariableFeatures+ScaleData三步合一，但对内存要求更高"
        ]
      },
      {
        id: "1c",
        title: "1c 降维聚类",
        summary: "注意，这一步其实已经包含在1b的代码里了（RunUMAP + FindClusters）。这里单独列出来是为了解释UMAP图怎么看。",
        reason: "PCA把几万维的基因表达压缩到30个主成分，UMAP再把30维压缩到2维让人眼能看。聚类（Louvain/Leiden算法）在30维的KNN图上把\"表达谱相似的细胞\"自动分组。每个cluster大致对应一种细胞类型或状态。",
        language: "r",
        code: ``,
        parameters: [],
        plots: [
          { description: "**UMAP（按cluster着色）**: 每个点是一个细胞。好的结果：每个cluster是一个紧凑的团，不同cluster之间有清晰边界。坏的结果：所有细胞混成一坨（dims不够或整合过度）；太多碎片化的小cluster（resolution太高）" },
          { description: "**UMAP（按样本着色）**: 验证整合效果。好的结果：每个cluster里有多个样本的细胞。坏的结果：某个cluster只有一个样本的细胞（batch effect残留或该样本特有的生物学信号）" }
        ],
        errors: [],
        tips: [
          "UMAP的距离不代表真实的表达差异！两个cluster在UMAP上离得远不代表它们差异大，UMAP只保留局部结构",
          "每次RunUMAP结果会稍有不同（有随机种子），加 `set.seed(42)` 在前面可以让结果可重复",
          "如果UMAP看起来像一坨面条，先检查dims是不是太少了（试试增加到40）"
        ]
      },
      {
        id: "1d",
        title: "1d 细胞注释",
        summary: "给每个cluster贴上生物学名字（如\"CD8+ T cell\"、\"Treg\"），这是整个项目最核心的一步。",
        reason: "聚类只告诉你\"这些细胞像\"，但不知道它们\"是什么\"。注释的质量决定后续所有分析的可信度——注释错了，DEG、CellChat、空间deconvolution全跟着错。",
        language: "r",
        code: `# ========== 1. 找每个cluster的marker基因 ==========
markers <- FindAllMarkers(obj,
  only.pos        = TRUE,    # 只找上调的
  min.pct         = 0.25,    # 至少在25%细胞中表达
  logfc.threshold = 0.25)    # 最小FC阈值

# 看每个cluster的top10
top10 <- markers %>%
  group_by(cluster) %>%
  top_n(10, wt = avg_log2FC)

# ========== 2. 可视化验证 ==========
# DotPlot：最常用的注释验证图
DotPlot(obj,
  features = c(
    # T cells
    "CD3E","CD3D",
    # CD4
    "CD4","CCR7","LEF1",
    # CD8
    "CD8A","CD8B",
    # NK
    "NCAM1","NKG7","GNLY",
    # Treg
    "FOXP3","IL2RA",
    # Exhaustion
    "PDCD1","TOX","HAVCR2","CTLA4",
    # Cytotoxicity
    "GZMB","GZMK","PRF1",
    # B cells
    "MS4A1","CD79A",
    # Monocyte/Macrophage
    "CD14","CD68","LYZ",
    # DC
    "CLEC9A","CLEC10A",
    # Fibroblast
    "COL1A1","DCN",
    # Endothelial
    "PECAM1","VWF",
    # Hepatocyte
    "ALB","APOB"
  )) + RotatedAxis()

# FeaturePlot：在UMAP上看单个基因的分布
FeaturePlot(obj,
  features = c("CD3E","CD8A","FOXP3","NCAM1"),
  ncol = 2)

# ========== 3. 手动注释 ==========
obj <- RenameIdents(obj,
  "0" = "CD8+ effector T",
  "1" = "CD4+ central memory T",
  "2" = "Treg",
  "3" = "CD56dim NK",
  "4" = "CD8+ terminally exhausted T",
  # ... 逐个cluster根据marker判断
)
obj$cell_type <- Idents(obj)

# ========== 4. 注释后的UMAP ==========
DimPlot(obj, group.by = "cell_type", label = TRUE, repel = TRUE)`,
        parameters: [],
        plots: [],
        errors: [
          { message: "FindAllMarkers 跑了几十分钟还没完", reason: "细胞数太多（>10万）", solution: "加 test.use = \"wilcox\" 明确使用Wilcoxon（最快），或先downsample" },
          { message: "某个cluster没有明显marker", reason: "可能是混合群/过渡状态", solution: "尝试提高resolution再分，或检查是否是batch effect残留" },
          { message: "DotPlot报错 Feature not found", reason: "基因名拼错或不在数据中", solution: "用 \`rownames(obj)[grep(\"CD8\", rownames(obj))]\` 检查" }
        ],
        tips: [
          "不要完全依赖自动注释工具（SingleR等），它们经常在细分亚群上出错，一定要人工验证",
          "不要因为marker基因表达微弱就排除某个注释——要综合看多个marker的模式",
          "注释是一个迭代过程：先粗注释大类（T/B/NK/Myeloid），保存后再subset出T细胞做精细亚群注释",
          "可以用 \`Seurat::FindAllMarkers\` 找到数据驱动的marker后，去文献/CellMarker数据库比对"
        ]
      },
      {
        id: "1e",
        title: "1e 差异表达 DEG",
        summary: "在特定细胞亚群内部比较两组条件（如regular vs non_regular）的基因表达差异。",
        reason: "回答\"同一种细胞在两种条件下哪些基因表达不同\"。不是在所有细胞上做，而是锁定某个亚群（如CD8+ exhausted T）后再比较——这样才是真正的细胞类型特异性差异。",
        language: "r",
        code: `# ========== 单个亚群DEG ==========
tex <- subset(obj, cell_type == "CD8+ terminally exhausted T")
Idents(tex) <- "condition"

deg <- FindMarkers(tex,
  ident.1         = "regular",
  ident.2         = "non_regular",
  min.pct         = 0.1,
  logfc.threshold = 0.25,
  test.use        = "wilcox")

deg$gene <- rownames(deg)
deg$sig  <- deg$p_val_adj < 0.05 & abs(deg$avg_log2FC) > 0.5

# ========== 批量对所有亚群做DEG ==========
cell_types <- unique(obj$cell_type)
all_deg <- list()

for (ct in cell_types) {
  message("Processing: ", ct)
  sub <- subset(obj, cell_type == ct)
  if (min(table(sub$condition)) < 30) {
    message("  Skipped: too few cells")
    next
  }
  Idents(sub) <- "condition"
  deg <- FindMarkers(sub,
    ident.1 = "regular",
    ident.2 = "non_regular",
    min.pct = 0.1,
    logfc.threshold = 0.25)
  deg$gene      <- rownames(deg)
  deg$cell_type <- ct
  all_deg[[ct]] <- deg
}

all_deg_df <- do.call(rbind, all_deg)
write.csv(all_deg_df, "all_celltype_deg.csv")

# ========== 火山图 ==========
library(EnhancedVolcano)
EnhancedVolcano(deg,
  lab      = deg$gene,
  x        = "avg_log2FC",
  y        = "p_val_adj",
  pCutoff  = 0.05,
  FCcutoff = 0.5,
  title    = "CD8+ Tex: regular vs non_regular")

# ========== 热图 ==========
top_up   <- deg %>% filter(p_val_adj < 0.05, avg_log2FC > 0) %>% top_n(20, avg_log2FC) %>% pull(gene)
top_down <- deg %>% filter(p_val_adj < 0.05, avg_log2FC < 0) %>% top_n(20, -avg_log2FC) %>% pull(gene)
DoHeatmap(tex, features = c(top_up, top_down), group.by = "condition") + scale_fill_viridis_c()`,
        parameters: [
          { name: "test.use", recommended: "\"wilcox\"", role: "统计检验方法", whenToChange: "wilcox最快最常用。大样本量可用\"MAST\"校正dropout" },
          { name: "min.pct", recommended: "0.1", role: "至少在N%细胞中表达", whenToChange: "太低引入噪声，太高漏掉低表达基因" },
          { name: "logfc.threshold", recommended: "0.25", role: "预过滤FC阈值", whenToChange: "加速计算用，设0可拿到全部基因但很慢" },
          { name: "min.cells.group", recommended: "3", role: "每组最少细胞", whenToChange: "亚群<30个细胞时结果不可靠" }
        ],
        plots: [],
        errors: [
          { message: "cell group 1 has fewer than 3 cells", reason: "亚群太少", solution: "subset前用 table(obj$cell_type, obj$condition) 检查数量" },
          { message: "结果0个显著基因", reason: "真的没差异/阈值太严", solution: "放宽logfc.threshold到0.1，或检查condition列名是否拼写正确" },
          { message: "p_val_adj全是1", reason: "用Bonferroni校正后过于严格", solution: "可手动用BH方法：p.adjust(deg$p_val, method=\"BH\")" }
        ],
        tips: []
      },
      {
        id: "1f",
        title: "1f 通路富集 GO/KEGG/GSEA",
        summary: "把差异基因\"归类\"到已知功能通路上，从基因列表变成生物学故事。",
        reason: "几百个差异基因一个个看没意义。GO/KEGG把它们归类到功能通路（如\"T cell exhaustion\"、\"cytokine signaling\"），让你知道差异集中在什么生物学功能上。",
        language: "r",
        code: `library(clusterProfiler)
library(org.Hs.eg.db)

# ========== GO富集（上调基因）==========
up_genes <- deg %>%
  filter(p_val_adj < 0.05, avg_log2FC > 0.5) %>%
  pull(gene)

ego <- enrichGO(
  gene         = up_genes,
  OrgDb        = org.Hs.eg.db,
  keyType      = "SYMBOL",
  ont          = "BP",          # BP=生物过程 MF=分子功能 CC=细胞组分
  pAdjustMethod = "BH",
  pvalueCutoff = 0.05,
  qvalueCutoff = 0.2)

dotplot(ego, showCategory = 15)
barplot(ego, showCategory = 15)

# ========== KEGG富集 ==========
# KEGG需要Entrez ID
gene_ids <- bitr(up_genes, fromType="SYMBOL", toType="ENTREZID", OrgDb=org.Hs.eg.db)
ekegg <- enrichKEGG(gene = gene_ids$ENTREZID, organism = "hsa", pvalueCutoff = 0.05)
dotplot(ekegg, showCategory = 15)

# ========== GSEA（不设阈值，用全部基因排序）==========
# ⚠️ 需要用 logfc.threshold=0 的 FindMarkers 结果！
deg_all <- FindMarkers(tex,
  ident.1 = "regular", ident.2 = "non_regular",
  min.pct = 0.1, logfc.threshold = 0)

deg_all$gene <- rownames(deg_all)
deg_mapped <- merge(deg_all,
  bitr(deg_all$gene, "SYMBOL", "ENTREZID", org.Hs.eg.db),
  by.x = "gene", by.y = "SYMBOL")

gene_list <- deg_mapped$avg_log2FC
names(gene_list) <- deg_mapped$ENTREZID
gene_list <- sort(gene_list, decreasing = TRUE)

gsea_result <- gseGO(
  geneList     = gene_list,
  OrgDb        = org.Hs.eg.db,
  ont          = "BP",
  minGSSize    = 15,
  maxGSSize    = 500,
  pvalueCutoff = 0.05)

dotplot(gsea_result, showCategory = 15, split = ".sign") +
  facet_grid(~.sign)

# 单条通路的Running Score图
gseaplot2(gsea_result, geneSetID = 1)`,
        parameters: [],
        plots: [],
        errors: [
          { message: "No gene can be mapped", reason: "基因名格式不对", solution: "检查是不是Ensembl ID，需要先转成SYMBOL" },
          { message: "KEGG没有结果", reason: "网络问题，KEGG服务器在日本", solution: "设置 options(clusterProfiler.download.method = \"wget\")，或用KEGG的本地数据库" },
          { message: "enrichGO结果0行", reason: "差异基因太少或没有富集到显著通路", solution: "放宽qvalueCutoff到0.3，或合并上下调基因一起分析" },
          { message: "GSEA的gene_list有NA", reason: "bitr转换时有些基因没有对应的ENTREZID", solution: "加 gene_list <- gene_list[!is.na(gene_list)]" }
        ],
        tips: [
          "GO和GSEA建议都做。GO直观，GSEA更灵敏",
          "⚠️ GSEA必须用 logfc.threshold=0 的完整结果！如果用了已经过滤的DEG结果，GSEA就不准了",
          "不要只看p值最小的通路，也要看GeneRatio和实际富集的基因"
        ]
      },
      {
        id: "1g",
        title: "1g 细胞比例分析",
        summary: "统计每种细胞在不同条件下的占比变化，回答\"哪种细胞在哪里变多/变少了\"。",
        reason: "分析疾病与健康样本时，细胞数量比例的变化往往指示疾病微环境的特征和免疫反应的强烈程度。",
        language: "r",
        code: `# 统计比例
prop_df <- obj@meta.data %>%
  group_by(orig.ident, cell_type, condition, region) %>%
  summarise(n = n()) %>%
  group_by(orig.ident) %>%
  mutate(prop = n / sum(n))

# 柱状图
ggplot(prop_df, aes(x = region, y = prop, fill = condition)) +
  geom_bar(stat = "summary", position = "dodge") +
  stat_summary(fun.data = mean_se, geom = "errorbar",
    position = position_dodge(0.9), width = 0.2) +
  facet_wrap(~cell_type, scales = "free_y") +
  theme_classic()

# 统计检验
wilcox.test(
  prop_df$prop[prop_df$condition == "regular"],
  prop_df$prop[prop_df$condition == "non_regular"])`,
        parameters: [],
        plots: [],
        errors: [],
        tips: []
      },
      {
        id: "1h",
        title: "1h 细胞通讯 CellChat",
        summary: "推断细胞间通过配体-受体对在\"对话\"，并比较两组的通讯网络差异。",
        reason: "单细胞不只独立存在，微环境中的细胞相互作用非常关键。CellChat可以通过已知的受体-配体数据库，推断并比较不同状态下的细胞串扰。",
        language: "r",
        code: `library(CellChat)

# ========== 构建单组CellChat ==========
obj_reg <- subset(obj, condition == "regular")
cc_reg <- createCellChat(
  object   = GetAssayData(obj_reg, slot = "data"),
  meta     = obj_reg@meta.data,
  group.by = "cell_type")

cc_reg@DB <- CellChatDB.human
cc_reg <- subsetData(cc_reg)
cc_reg <- identifyOverExpressedGenes(cc_reg)
cc_reg <- identifyOverExpressedInteractions(cc_reg)
cc_reg <- computeCommunProb(cc_reg, type = "triMean", population.size = TRUE)
cc_reg <- computeCommunProbPathway(cc_reg)
cc_reg <- aggregateNet(cc_reg)

# 对 non_regular 重复同样流程 → cc_nonreg

# ========== 两组比较 ==========
cc_list <- list(regular = cc_reg, non_regular = cc_nonreg)
cc_merged <- mergeCellChat(cc_list, add.names = names(cc_list))

# 总体差异
compareInteractions(cc_merged, show.legend = TRUE)
netVisual_diffInteraction(cc_merged, weight.scale = TRUE, measure = "weight")
netVisual_heatmap(cc_merged, measure = "weight", comparison = c(1, 2))

# 通路排名对比
rankNet(cc_merged, mode = "comparison", comparison = c(1, 2))

# 特定通路
netVisual_aggregate(cc_list[[1]], signaling = "PD-L1")
netVisual_aggregate(cc_list[[2]], signaling = "PD-L1")

# Bubble Plot
netVisual_bubble(cc_reg,
  sources.use = c("Tumor"),
  targets.use = c("CD8+ terminally exhausted T", "Treg"),
  remove.isolate = TRUE)`,
        parameters: [],
        plots: [],
        errors: [
          { message: "Error: object 'meta' not found", reason: "CellChat v2 API变了", solution: "v2用 `createCellChat(obj_seurat, group.by = \"cell_type\")` 直接传Seurat对象" },
          { message: "某些细胞类型在某组里不存在", reason: "合并比较时两组细胞类型不一致", solution: "用 `liftCellChat` 统一两组的细胞类型列表" },
          { message: "computeCommunProb 报错 NaN", reason: "某群细胞太少", solution: "检查 min.cells 参数或合并相似亚群" }
        ],
        tips: []
      },
      {
        id: "1i",
        title: "1i 拟时序分析 Monocle3/scVelo",
        summary: "推断细胞状态转变的动态轨迹，如T细胞从progenitor到terminally exhausted的耗竭过程。",
        reason: "细胞的分化和耗竭是一个连续变化的过程，简单的离散聚类无法体现这种连续的基因表达变化。拟时序可以排序单细胞的\"发育时间\"。",
        language: "r",
        code: `# ========== Monocle3 ==========
library(monocle3)
library(SeuratWrappers)

# 取目标亚群（不要把所有细胞都放进来）
cd8 <- subset(obj, cell_type %in% c(
  "CD8+ central memory T", "CD8+ effector T",
  "CD8+ progenitor exhausted T", "CD8+ terminally exhausted T"))

cds <- as.cell_data_set(cd8)
cds <- preprocess_cds(cds, num_dim = 30)
cds <- reduce_dimension(cds)
cds <- cluster_cells(cds)
cds <- learn_graph(cds, use_partition = FALSE, close_loop = FALSE)

# 选起始细胞
root_cells <- colnames(cds)[colData(cds)$cell_type == "CD8+ central memory T"]
cds <- order_cells(cds, root_cells = root_cells)

# 可视化
plot_cells(cds, color_cells_by = "pseudotime", cell_size = 0.8)
plot_cells(cds, color_cells_by = "cell_type", cell_size = 0.8)

# 找沿轨迹变化的基因
pt_genes <- graph_test(cds, neighbor_graph = "principal_graph", cores = 4)

# 把伪时间导回Seurat
cd8$pseudotime <- pseudotime(cds)[colnames(cd8)]`,
        parameters: [],
        plots: [],
        errors: [
          { message: "as.cell_data_set 报错", reason: "SeuratWrappers版本问题", solution: "remotes::install_github('satijalab/seurat-wrappers')" },
          { message: "轨迹方向反了", reason: "root选错了", solution: "重新选一个你认为最\"原始\"的细胞群作为起点" },
          { message: "scVelo: KeyError: 'spliced'", reason: "loom文件没有正确合并", solution: "确认velocyto已经运行，且loom中包含spliced/unspliced矩阵" }
        ],
        tips: []
      }
    ]
  },
  {
    id: "module-2",
    title: "② scATAC-seq 表观组学",
    color: "bg-purple-600",
    darkColor: "bg-purple-500",
    steps: [
      {
        id: "2a",
        title: "2a ATAC预处理 QC+降维",
        summary: "识别基因组开放区域（peak）→ 过滤低质量细胞 → TF-IDF+LSI降维聚类。",
        reason: "从开放染色质测序数据中提取生物学上有意义的信号。",
        language: "r",
        code: `library(Signac)
library(Seurat)
library(EnsDb.Hsapiens.v86)

counts <- Read10X_h5("filtered_peak_bc_matrix.h5")
metadata <- read.csv("singlecell.csv", row.names = 1)

chrom_assay <- CreateChromatinAssay(counts = counts,
  sep = c(":", "-"), genome = "hg38",
  fragments = "fragments.tsv.gz",
  min.cells = 10, min.features = 200)

atac_obj <- CreateSeuratObject(chrom_assay, assay = "ATAC", meta.data = metadata)
atac_obj <- NucleosomeSignal(atac_obj)
atac_obj <- TSSEnrichment(atac_obj, fast = FALSE)

# 过滤
atac_obj <- subset(atac_obj,
  peak_region_fragments > 3000 & peak_region_fragments < 20000 &
  pct_reads_in_peaks > 15 & nucleosome_signal < 4 & TSS.enrichment > 3)

# 降维：TF-IDF → SVD
atac_obj <- RunTFIDF(atac_obj)
atac_obj <- FindTopFeatures(atac_obj, min.cutoff = "q0")
atac_obj <- RunSVD(atac_obj)

# ⚠️ 永远跳过dim 1！
atac_obj <- RunUMAP(atac_obj, reduction = "lsi", dims = 2:30)
atac_obj <- FindNeighbors(atac_obj, reduction = "lsi", dims = 2:30)
atac_obj <- FindClusters(atac_obj, resolution = 0.5)`,
        parameters: [],
        plots: [],
        errors: [],
        tips: [
          "⚠️ ATAC的第一个LSI维度几乎总是和测序深度相关，必须跳过：dims = 2:30，不是1:30！",
          "用 `DepthCor(atac_obj)` 可以检查每个LSI维度和depth的相关性"
        ]
      },
      {
        id: "2b",
        title: "2b Label Transfer (RNA→ATAC)",
        summary: "ATAC没法直接用marker注释，所以把scRNA的注释\"教\"给ATAC。",
        reason: "通过已注释的RNA数据为缺乏强表达信号的ATAC细胞进行自动注释。",
        language: "r",
        code: `gene.activities <- GeneActivity(atac_obj)
atac_obj[["RNA_approx"]] <- CreateAssayObject(counts = gene.activities)
atac_obj <- NormalizeData(atac_obj, assay = "RNA_approx")

transfer.anchors <- FindTransferAnchors(
  reference = rna_obj, query = atac_obj,
  features = VariableFeatures(rna_obj),
  reference.assay = "RNA", query.assay = "RNA_approx",
  reduction = "cca")

predicted <- TransferData(
  anchorset = transfer.anchors,
  refdata = rna_obj$cell_type,
  weight.reduction = atac_obj[["lsi"]],
  dims = 2:30)

atac_obj <- AddMetaData(atac_obj, metadata = predicted)

# 检查prediction score
VlnPlot(atac_obj, "prediction.score.max", group.by = "predicted.id", pt.size = 0)`,
        parameters: [],
        plots: [],
        errors: [],
        tips: []
      }
    ]
  },
  {
    id: "module-3",
    title: "③ RNA+ATAC 联合整合",
    color: "bg-amber-600",
    darkColor: "bg-amber-500",
    steps: [
      {
        id: "3a",
        title: "3a WNN整合 + 联合UMAP",
        summary: "使用Weighted Nearest Neighbor结合两种组学计算联合嵌入。",
        reason: "同时考量RNA和ATAC特征可以显著改善相近细胞类群的分辨率。",
        language: "r",
        code: `# 10x Multiome场景
obj <- FindMultiModalNeighbors(obj,
  reduction.list = list("pca", "lsi"),
  dims.list = list(1:30, 2:30))

obj <- RunUMAP(obj, nn.name = "weighted.nn", reduction.name = "wnn.umap")
obj <- FindClusters(obj, graph.name = "wsnn", resolution = 0.5)
DimPlot(obj, reduction = "wnn.umap", group.by = "cell_type", label = TRUE)`,
        parameters: [],
        plots: [],
        errors: [],
        tips: []
      },
      {
        id: "3b",
        title: "3b 差异可及性, Motif & Peak-to-Gene",
        summary: "寻找不同基因组特征差异、Motif分析及Peak-to-Gene联动。",
        reason: "表观层次分析差异性以及反向推导转录因子的作用域网络。",
        language: "r",
        code: `library(chromVAR)
library(JASPAR2020)
library(TFBSTools)
library(BSgenome.Hsapiens.UCSC.hg38)

# 差异peak
da_peaks <- FindMarkers(atac_obj,
  ident.1 = "regular", ident.2 = "non_regular",
  min.pct = 0.05, test.use = "LR", latent.vars = "nCount_ATAC")

# Motif
pfm <- getMatrixSet(JASPAR2020,
  opts = list(collection = "CORE", tax_group = "vertebrates"))
atac_obj <- AddMotifs(atac_obj, genome = BSgenome.Hsapiens.UCSC.hg38, pfm = pfm)
atac_obj <- RunChromVAR(atac_obj, genome = BSgenome.Hsapiens.UCSC.hg38)

# Coverage plot
CoveragePlot(atac_obj, region = "PDCD1", group.by = "predicted.id")

# Peak-to-Gene
links <- LinkPeaks(obj, peak.assay = "ATAC", expression.assay = "SCT",
  genes.use = c("PDCD1", "TOX", "HAVCR2"))`,
        parameters: [],
        plots: [],
        errors: [],
        tips: []
      }
    ]
  },
  {
    id: "module-4",
    title: "④ 空间转录组 Stereo-seq",
    color: "bg-emerald-600",
    darkColor: "bg-emerald-500",
    steps: [
      {
        id: "4a",
        title: "4a-4g 空间全流程分析",
        summary: "图像配准，细胞分割，空间聚类，Deconvolution及空间通讯分析。",
        reason: "结合组织空间属性对细胞状态、空间共定位及通讯网络进行分析。",
        language: "python",
        code: `# 4b 分割
python Segmentation.py \\
  --gem sample.gem.gz --image sample_ssDNA.tif \\
  --block_size 13 --offset 0.03 --min_dist 11 \\
  --expand_distance 5 --umi.filter 50

# 4c 空间聚类 (R)
obj <- SCTransform(obj, assay = "Spatial")
obj <- RunPCA(obj) %>% RunUMAP(dims = 1:30)
obj <- FindNeighbors(obj, dims = 1:30) %>% FindClusters(resolution = 0.5)

# 4d RCTD deconvolution (R)
library(spacexr)
reference <- Reference(GetAssayData(rna_obj, slot = "counts"), rna_obj$cell_type)
puck <- SpatialRNA(coords, GetAssayData(spatial_obj, slot = "counts"))
rctd <- create.RCTD(puck, reference, max_cores = 8)
rctd <- run.RCTD(rctd, doublet_mode = "full")
weights <- normalize_weights(rctd@results$weights)

# 4e 共定位 (Python)
import squidpy as sq
sq.gr.spatial_neighbors(adata, coord_type="generic")
sq.gr.nhood_enrichment(adata, cluster_key="cell_type")
sq.pl.nhood_enrichment(adata, cluster_key="cell_type")

# 4f 空间梯度分析: 计算每个spot到边界距离 -> 画曲线

# 4g 空间通讯 COMMOT (Python)
import commot as ct
ct.tl.spatial_communication(adata, database_name="CellChat", species="human", dis_thr=500)`,
        parameters: [],
        plots: [],
        errors: [],
        tips: []
      }
    ]
  },
  {
    id: "module-5",
    title: "⑤ 临床关联",
    color: "bg-red-600",
    darkColor: "bg-red-500",
    steps: [
      {
        id: "5a",
        title: "5a-5b 生存分析与验证",
        summary: "将单细胞和空间特征与真实世界临床数据(如生存期、预后)进行回归分析。",
        reason: "从基础研究过渡到转化医学的必经之路。",
        language: "r",
        code: `library(survival)
library(survminer)

fit <- survfit(Surv(OS_time, OS_status) ~ group, data = clinical_df)
ggsurvplot(fit, pval = TRUE, risk.table = TRUE)

cox <- coxph(Surv(OS_time, OS_status) ~ Treg_score + exhaustion_score + stage, data = clinical_df)
summary(cox)`,
        parameters: [],
        plots: [],
        errors: [],
        tips: []
      }
    ]
  }
];

export const allSteps = modules.flatMap(m => m.steps);
