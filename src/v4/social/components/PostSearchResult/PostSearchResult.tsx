import React, { useState } from 'react';
import { COMPONENT_ID } from '~/v4/constants/customization';
import { EmptySearchResult } from '~/v4/social/internal-components/EmptySearchResult';
import {
  AmityPostCategory,
  AmityPostContentComponentStyle,
  PostContent,
} from '~/v4/social/components/PostContent/PostContent';
import { usePageBehavior } from '~/v4/core/providers/PageBehaviorProvider';
import { PostContentSkeleton } from '~/v4/social/components/PostContent/PostContentSkeleton';
import { Divider } from '~/v4/social/elements/Divider';
import { useAmityComponent } from '~/v4/core/hooks/uikit';
import useIntersectionObserver from '~/v4/core/hooks/useIntersectionObserver';
import { NoInternetConnectionHoc } from '~/v4/social/internal-components/NoInternetConnection/NoInternetConnectionHoc';
import { useResponsive } from '~/v4/core/hooks/useResponsive';
import { hashtagRegex } from '~/v4/social/utils/hashtagRegex';
import styles from './PostSearchResult.module.css';

type PostSearchResultProps = {
  pageId?: string;
  keyword: string;
  isLoading: boolean;
  onLoadMore: () => void;
  onClosePopover?: () => void;
  postCollection: Amity.Post[];
};

export const PostSearchResult = ({
  keyword,
  pageId = '*',
  isLoading,
  onLoadMore,
  onClosePopover,
  postCollection = [],
}: PostSearchResultProps) => {
  const componentId = COMPONENT_ID.POST_SEARCH_RESULT;

  const { themeStyles, accessibilityId, isExcluded } = useAmityComponent({ pageId, componentId });

  const [intersectionNode, setIntersectionNode] = useState<HTMLDivElement | null>(null);
  const { AmitySocialGlobalSearchPageBehavior } = usePageBehavior();
  const { isDesktop } = useResponsive();

  const filteredPosts = React.useMemo(() => {
    if (!keyword?.startsWith('#')) {
      return postCollection;
    }

    const searchTerm = keyword.slice(1).toLowerCase();

    return postCollection?.filter((post) => {
      if (
        post.dataType === 'text' &&
        post.data &&
        typeof post.data === 'object' &&
        'text' in post.data
      ) {
        const postText = (post.data as { text: string }).text || '';

        for (const match of postText.matchAll(hashtagRegex)) {
          if (match[1]?.toLowerCase() === searchTerm) {
            return true;
          }
        }
      }
      return false;
    });
  }, [keyword, postCollection]);

  useIntersectionObserver({ onIntersect: () => onLoadMore(), node: intersectionNode });

  // Owned by a module and never asked. The component kept rendering
  // after its module was switched off.
  if (isExcluded) return null;

  return (
    <div className={styles.postSearchResult} style={themeStyles} data-testid={accessibilityId}>
      <NoInternetConnectionHoc
        page="global-search"
        className={styles.postSearchResult__noInternetConnectionHoc}
      >
        {filteredPosts?.length > 0 &&
          filteredPosts.map((post, index) => {
            const isLastItem = index === filteredPosts.length - 1;
            return (
              <div
                key={post.postId}
                onClick={() => {
                  if (isDesktop) {
                    onClosePopover?.();
                  }
                  AmitySocialGlobalSearchPageBehavior?.goToPostDetailPage?.({
                    postId: post.postId,
                    keyword: keyword,
                  });
                }}
                className={styles.postSearchResult__postContentContainer}
              >
                <PostContent
                  pageId={pageId}
                  post={post as any}
                  category={AmityPostCategory.GENERAL}
                  style={AmityPostContentComponentStyle.FEED}
                  keyword={keyword}
                  isSearchPost
                  className={styles.postSearchResult__postContent}
                  onClick={() => {
                    if (isDesktop) {
                      onClosePopover?.();
                    }
                    AmitySocialGlobalSearchPageBehavior?.goToPostDetailPage?.({
                      postId: post.postId,
                      keyword: keyword,
                    });
                  }}
                />
                <Divider className={styles.postSearchResult__divider} isLastChild={isLastItem} />
              </div>
            );
          })}
        {isLoading
          ? Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className={styles.postSearchResult__postContentSkeletonContainer}>
                <PostContentSkeleton />
                <Divider />
              </div>
            ))
          : null}
        {!isLoading && (filteredPosts?.length === 0 || !filteredPosts) && <EmptySearchResult />}
      </NoInternetConnectionHoc>

      <div ref={(node) => setIntersectionNode(node)} />
    </div>
  );
};
